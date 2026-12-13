import type {
  Evaluator,
  PolicyEngine,
  Projection,
  RequirementSupport,
  WireCall,
} from '../core/engine';
import { allow, deny, viaWire } from '../core/engine';
import type { AccessRequest, Scenario } from '../core/scenario';
import type { L, Lang } from '../i18n';
import { ensureRegoLoaded, evalRego } from './regoRuntime';

const COMMENTS: Record<string, L> = {
  R1: { en: '# the owner can edit', ja: '# owner は編集できる' },
  R2: {
    en: '# an admin of the containing folder can also edit',
    ja: '# 所属フォルダの admin も編集できる',
  },
  R4: {
    en: '# anyone can view a public document',
    ja: '# 公開文書は誰でも閲覧できる',
  },
};

export function buildPolicy(requirements: readonly string[], lang: Lang): string {
  const has = (r: string) => requirements.includes(r);
  const parts: string[] = ['package authz', '', 'default allow := false'];

  const businessHours = has('R3') ? ['\tinput.context.hour >= 9', '\tinput.context.hour < 18'] : [];

  if (has('R1')) {
    parts.push(
      '',
      COMMENTS.R1[lang],
      'allow if {',
      '\tinput.action == "edit"',
      '\tdata.documents[input.resource].owner == input.subject',
      ...businessHours,
      '}',
    );
  }
  if (has('R2')) {
    parts.push(
      '',
      COMMENTS.R2[lang],
      'allow if {',
      '\tinput.action == "edit"',
      '\tfolder := data.documents[input.resource].folder',
      '\tdata.folders[folder].admins[_] == input.subject',
      ...businessHours,
      '}',
    );
  }
  if (has('R4')) {
    parts.push(
      '',
      COMMENTS.R4[lang],
      'allow if {',
      '\tinput.action == "view"',
      '\tdata.documents[input.resource].isPublic',
      '}',
    );
  }
  return parts.join('\n');
}

const SUPPORT: Record<string, RequirementSupport> = {
  R1: {
    level: 'native',
    note: {
      en: 'Input is arbitrary JSON and can be referenced directly.',
      ja: '入力が任意の JSON であり、そのまま参照して記述できる。',
    },
  },
  R2: {
    level: 'native',
    note: {
      en: 'Look up the folder and scan its admins. The traversal is written by hand, so deeper hierarchies mean writing recursion yourself.',
      ja: 'folder を引いて admins を走査する。関係の探索を自分で記述するため、階層が深くなる場合は再帰を自作することになる。',
    },
  },
  R3: {
    level: 'native',
    note: {
      en: 'Since input is arbitrary JSON, context is just another field. Two more lines.',
      ja: 'input が任意の JSON であるため context も単なるフィールドであり、条件を2行追加するだけで済む。',
    },
  },
  R4: {
    level: 'native',
    note: {
      en: 'A resource attribute lookup.',
      ja: 'リソース属性の参照である。',
    },
  },
};

/** The input document. `data` (documents and folders) is loaded once per stage. */
export function regoWire(req: AccessRequest): WireCall {
  const payload = {
    subject: req.subject,
    action: req.action,
    resource: req.resource,
    context: req.context,
  };
  const j = JSON.stringify;
  return {
    payload,
    code: [
      `input := {"subject": ${j(req.subject)},`,
      `          "action": ${j(req.action)},`,
      `          "resource": ${j(req.resource)},`,
      `          "context": {"hour": ${req.context.hour}, "mfa": ${req.context.mfa}}}`,
    ].join('\n'),
  };
}

export const regoEngine: PolicyEngine = {
  meta: {
    id: 'rego',
    name: 'OPA / Rego',
    paradigm: {
      en: 'A general-purpose policy language over any JSON',
      ja: '任意の JSON を扱う汎用のポリシー言語',
    },
    origin: 'CNCF (from Styra)',
    tagline: {
      en: 'The most expressive engine here, and the one that leaves the most to the person writing it.',
      ja: 'ここで扱うエンジンの中で最も表現力が高く、そのぶん書き手に委ねる部分も多い。',
    },
  },

  wire: regoWire,

  project(scenario: Scenario, requirements: readonly string[], lang: Lang): Projection {
    return {
      sources: [
        {
          label: 'policy.rego',
          lang: 'rego',
          code: buildPolicy(requirements, lang),
          note: {
            en: 'Each rule is a few more lines. Nothing in the language stops you from writing something else entirely.',
            ja: 'どのルールも数行の追加で書ける。言語の側には、まったく別のことを書いてしまうのを止める仕組みがない。',
          },
        },
        {
          label: 'data.json',
          lang: 'json',
          code: JSON.stringify(
            { documents: scenario.documents, folders: scenario.folders },
            null,
            2,
          ),
          note: {
            en: 'Data is arbitrary JSON with no schema. A misspelled field is not an error: the reference is undefined, the rule does not match, and the request is quietly denied.',
            ja: 'data はスキーマのない任意の JSON である。フィールド名を誤ってもエラーにはならず、参照が undefined になってルールが成立せず、黙って拒否される。',
          },
        },
      ],
      support: SUPPORT,
    };
  },

  async prepare(scenario: Scenario, requirements: readonly string[]): Promise<Evaluator> {
    await ensureRegoLoaded();
    return regoEvaluator(scenario, buildPolicy(requirements, 'en'));
  },
};

/** Evaluate an arbitrary policy against the scenario. The module must already be loaded. */
export function regoEvaluator(scenario: Scenario, policy: string): Evaluator {
  return viaWire(regoWire, async (input) => {
    const res = evalRego(
      policy,
      'data.authz.allow',
      input,
      { documents: scenario.documents, folders: scenario.folders },
      false,
    );

    if (!res.ok) {
      return {
        decision: 'deny' as const,
        reason: { en: 'Rego evaluation failed', ja: 'Rego の評価に失敗した' },
        error: res.error,
      };
    }
    return res.value === true
      ? allow({ en: 'An allow rule matched', ja: 'いずれかの allow ルールが成立した' })
      : deny({
          en: 'No allow rule matched, so default allow := false stands',
          ja: 'いずれの allow ルールも成立せず、default allow := false が適用された',
        });
  });
}
