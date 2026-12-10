import { cedar, ensureCedarLoaded } from './cedarRuntime';
import type {
  Evaluator,
  PolicyEngine,
  Projection,
  RequirementSupport,
  WireCall,
} from '../core/engine';
import { allow, deny, viaWire } from '../core/engine';
import { REQUIREMENTS, type AccessRequest, type Scenario } from '../core/scenario';
import type { L, Lang } from '../i18n';

const entityRef = (type: string, id: string) => ({ __entity: { type, id } });

function buildEntities(scenario: Scenario) {
  return [
    ...scenario.users.map((u) => ({ uid: { type: 'User', id: u }, attrs: {}, parents: [] })),
    ...Object.entries(scenario.folders).map(([id, f]) => ({
      uid: { type: 'Folder', id },
      attrs: { admins: f.admins.map((u) => entityRef('User', u)) },
      parents: [],
    })),
    ...Object.entries(scenario.documents).map(([id, d]) => ({
      uid: { type: 'Document', id },
      attrs: {
        owner: entityRef('User', d.owner),
        folder: entityRef('Folder', d.folder),
        isPublic: d.isPublic,
      },
      parents: [],
    })),
  ];
}

const COMMENTS: Record<string, L> = {
  R1: { en: '// the owner can edit', ja: '// 文書の所有者は編集できる' },
  R2: {
    en: '// an admin of the containing folder can also edit',
    ja: '// 所属フォルダの admin も編集できる',
  },
  R4: {
    en: '// anyone can view a public document',
    ja: '// 公開文書は誰でも閲覧できる',
  },
};

/**
 * One policy per rule, keyed by the rule's id. Cedar takes the ids as given, so a
 * decision names the rule that allowed it instead of an anonymous policy0.
 */
function buildPolicySet(requirements: readonly string[], lang: Lang): Record<string, string> {
  const has = (r: string) => requirements.includes(r);
  // R3 costs two extra comparisons and nothing else, because context is built into the
  // request model rather than having to be threaded in.
  const hours = has('R3') ? ' && context.hour >= 9 && context.hour < 18' : '';
  const out: Record<string, string> = {};

  if (has('R1')) {
    out.R1 =
      `${COMMENTS.R1[lang]}\n` +
      `permit(principal, action == Action::"edit", resource)\n` +
      `when { resource.owner == principal${hours} };`;
  }
  if (has('R2')) {
    out.R2 =
      `${COMMENTS.R2[lang]}\n` +
      `permit(principal, action == Action::"edit", resource)\n` +
      `when { resource.folder.admins.contains(principal)${hours} };`;
  }
  if (has('R4')) {
    out.R4 =
      `${COMMENTS.R4[lang]}\n` +
      `permit(principal, action == Action::"view", resource)\n` +
      `when { resource.isPublic };`;
  }
  return out;
}

function buildPolicies(requirements: readonly string[], lang: Lang): string {
  return Object.values(buildPolicySet(requirements, lang)).join('\n\n');
}

const SUPPORT: Record<string, RequirementSupport> = {
  R1: {
    level: 'native',
    note: {
      en: 'A direct attribute comparison. One policy covers it.',
      ja: 'resource の属性比較そのものであり、ポリシー1本で記述できる。',
    },
  },
  R2: {
    level: 'native',
    note: {
      en: "Follow the resource's folder reference and test set membership with contains. Cedar also has an entity hierarchy and an in operator; this page does not need them, because it holds the relationship as an attribute.",
      ja: 'resource から folder の参照を辿り、contains で集合の包含を判定する。Cedar には entity 階層と in 演算子も存在するが、このページでは関係を属性として保持しているため使用していない。',
    },
  },
  R3: {
    level: 'native',
    note: {
      en: 'Context is the fourth element of a request from the start, so this costs two extra comparisons and no restructuring.',
      ja: 'context がリクエストの第4項として最初から存在するため、比較を2つ加えるだけで済み、構造を変える必要がない。',
    },
  },
  R4: {
    level: 'native',
    note: {
      en: 'A resource attribute lookup, well within what Cedar was designed for; its syntax covers role-based, attribute-based and relation-based models alike.',
      ja: 'リソース属性の参照であり、Cedar の設計上の想定内にある。Cedar の構文はロール・属性・関係のいずれのモデルも対象としている。',
    },
  },
};

/** The request half of isAuthorized(); policies and entities are fixed per stage. */
interface CedarRequest {
  principal: { type: string; id: string };
  action: { type: string; id: string };
  resource: { type: string; id: string };
  context: { hour: number; mfa: boolean };
}

export function cedarWire(req: AccessRequest): WireCall<CedarRequest> {
  const payload: CedarRequest = {
    principal: { type: 'User', id: req.subject },
    action: { type: 'Action', id: req.action },
    resource: { type: 'Document', id: req.resource },
    context: { hour: req.context.hour, mfa: req.context.mfa },
  };
  return {
    payload,
    code: [
      'isAuthorized(',
      `  principal: User::"${req.subject}",`,
      `  action:    Action::"${req.action}",`,
      `  resource:  Document::"${req.resource}",`,
      `  context:   { hour: ${req.context.hour}, mfa: ${req.context.mfa} }`,
      ')',
    ].join('\n'),
  };
}

export const cedarEngine: PolicyEngine = {
  meta: {
    id: 'cedar',
    name: 'Cedar',
    paradigm: {
      en: 'A small policy language, deliberately limited',
      ja: '意図的に機能を絞った小さなポリシー言語',
    },
    year: 2023,
    origin: 'AWS',
    tagline: {
      en: 'Designed so policies can be checked against a schema and analyzed automatically.',
      ja: 'ポリシーをスキーマで検査し、自動で解析できるように設計されている。',
    },
  },

  wire: cedarWire,

  project(scenario: Scenario, requirements: readonly string[], lang: Lang): Projection {
    return {
      sources: [
        {
          label: 'policies.cedar',
          lang: 'cedar',
          code: buildPolicies(requirements, lang),
          note: {
            en: 'Each new rule adds one policy. Traversal and conditions are both handled by the language itself.',
            ja: '要件が増えてもポリシーが1本増えるだけである。関係の探索も条件も言語側が担う。',
          },
        },
        {
          label: 'entities.json',
          lang: 'json',
          code: JSON.stringify(buildEntities(scenario), null, 2),
          note: {
            en: 'Entities and their attributes live apart from the policies, so adding data never edits a policy.',
            ja: 'entity とその属性はポリシーから分離されている。データが増えてもポリシーは変更されない。',
          },
        },
      ],
      support: SUPPORT,
    };
  },

  async prepare(scenario: Scenario, requirements: readonly string[]): Promise<Evaluator> {
    await ensureCedarLoaded();
    const policies = buildPolicySet(requirements, 'en');
    const entities = buildEntities(scenario);

    return viaWire(cedarWire, async (call) => {
      const res = cedar.isAuthorized({
        ...call,
        policies: { staticPolicies: policies },
        entities,
      });

      if (res.type === 'failure') {
        return {
          decision: 'deny' as const,
          reason: { en: 'Policy evaluation failed', ja: 'ポリシーの評価に失敗した' },
          error: JSON.stringify(res.errors),
        };
      }

      const determining = res.response.diagnostics?.reason ?? [];
      if (res.response.decision === 'allow') {
        return allow(
          {
            en: `Allowed by the permit for “${determining.map((id) => REQUIREMENTS[id]?.name.en ?? id).join('”, “')}”`,
            ja: `「${determining.map((id) => REQUIREMENTS[id]?.name.ja ?? id).join('」「')}」の permit が成立した`,
          },
          determining.map((p) => `determining policy: ${p}`),
        );
      }
      return deny({
        en: 'No permit policy matched; Cedar denies by default',
        ja: 'いずれの permit ポリシーも成立しなかった (Cedar は既定で拒否する)',
      });
    });
  },
};
