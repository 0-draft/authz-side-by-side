export type Lang = 'en' | 'ja';
export const LANGS: Lang[] = ['en', 'ja'];
export const DEFAULT_LANG: Lang = 'en';
const STORAGE_KEY = 'authz-side-by-side.lang';
// The key used before the project was renamed. Read once so a saved choice survives.
const OLD_STORAGE_KEY = 'authz-playground.lang';

/** A piece of localized content. Both languages are always present. */
export interface L {
  en: string;
  ja: string;
}

export function readStoredLang(): Lang {
  try {
    const v = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(OLD_STORAGE_KEY);
    if (v === 'en' || v === 'ja') return v;
  } catch {
    // private browsing or blocked storage: fall through to the default
  }
  return DEFAULT_LANG;
}

export function storeLang(lang: Lang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // persistence is a convenience; the app works without it
  }
}

export const LANG_LABEL: Record<Lang, string> = { en: 'English', ja: '日本語' };

/** Interface copy. Domain content (requirements, engines) lives next to its data. */
export const UI = {
  docTitle: {
    en: 'Authz Side by Side: the same rules in Cedar, Rego, Casbin and Zanzibar',
    ja: 'Authz Side by Side: Cedar、Rego、Casbin、Zanzibar に同じルールを与える',
  },
  title: {
    en: 'Who may do what? The same four rules in five authorization engines.',
    ja: '誰が何をしてよいか。同じ4つのルールを5つの認可エンジンに渡す',
  },
  intro: {
    en: 'Every app has to decide who may do what. Here one small office’s four rules are handed to five authorization engines: Cedar, OPA / Rego, Casbin, Zanzibar-style ReBAC, and ReBAC with conditions. Four of them always agree. One cannot write the third rule at all.',
    ja: 'どんなアプリも「誰が何をしてよいか」を決めなければならない。このページでは、小さな会社の4つのルールを Cedar、OPA / Rego、Casbin、Zanzibar 型の ReBAC、ReBAC + Conditions (条件付き ReBAC) の5つの認可エンジンに渡す。4つは常に同じ答えを出す。残る1つは3つ目のルールを表現できない。',
  },
  verdictLabel: { en: 'The engines in one line each', ja: '各エンジンを1行で' },
  openingAnswers: { en: 'The five engines answer', ja: '5つのエンジンの答え' },
  openingPending: {
    en: 'Five engines have been given the same four rules. Asking them…',
    ja: '5つのエンジンに同じ4つのルールを渡し、問い合わせている…',
  },
  openingSplit: {
    en: 'Five engines were given the same four rules and asked this question. %1 say %2, one says %3. This page shows which one, and why.',
    ja: '5つのエンジンに同じ4つのルールを渡して、同じことを聞いた。%1つは「%2」、1つだけが「%3」と答える。どれがなぜそう答えるのかを、このページで見ていく。',
  },
  openingRead: {
    en: 'Five engines were given the same four rules and asked this question. This page compares how each one gets to its answer.',
    ja: '5つのエンジンに同じ4つのルールを渡して、同じことを聞いた。それぞれがどう答えに至るかを、このページで比べる。',
  },
  regoLoading: {
    en: 'Loading the OPA compiler, a WebAssembly module of about 8 MB gzipped (40 MB unpacked). Rego joins the comparison when it arrives.',
    ja: 'OPA コンパイラ (gzip で約 8 MB、展開後 40 MB の WebAssembly) を読み込み中。完了すると Rego が比較に加わる。',
  },
  engineFailed: {
    en: 'An engine could not be loaded and is missing from every comparison below:',
    ja: '次のエンジンを読み込めなかったため、以下の比較から外れている:',
  },
  langLabel: { en: 'Language', ja: '言語' },

  stagesLabel: { en: 'Rules in force', ja: '適用中のルール' },
  stageAdds: { en: 'Rule added at this stage', ja: 'このステージで追加するルール' },
  stageAgree: { en: 'all agree', ja: '全エンジン一致' },
  stageAgreePartial: { en: 'agree so far', ja: '読み込み済みは一致' },
  stageSplit: { en: '%1 split', ja: '%1 件で分岐' },
  stageUnseen: { en: 'not opened yet', ja: '未確認' },
  stageSplitShort: { en: '%1 split', ja: '%1件分岐' },
  stagePending: { en: 'evaluating', ja: '評価中' },

  askHeading: { en: 'Ask one question', ja: '1つの問いを投げる' },
  askLede: {
    en: 'Each line is one engine’s answer to this question at every hour of the day. A raised line means allow. Once a rule reads the clock, business hours are shaded, and red marks the hours where the engines disagree. Drag across the chart or use the arrow keys to move the hour.',
    ja: '各行は、この問いに対する1つのエンジンの答えを1日の各時刻について並べたものである。線が上がっている時刻は許可を表す。時刻を参照するルールが入ると営業時間を網掛けで示し、エンジン間で判定が分かれた時刻を赤で示す。チャート上をドラッグするか矢印キーで時刻を動かせる。',
  },
  askSentence: { en: 'Can %s %a %r at %h?', ja: '%s は %h に %r を %a できるか' },
  askSubjectLabel: { en: 'Subject', ja: 'サブジェクト' },
  askActionLabel: { en: 'Action', ja: 'アクション' },
  askResourceLabel: { en: 'Resource', ja: 'リソース' },
  hourLabel: { en: 'Hour of the request', ja: 'リクエストの時刻' },
  businessHours: { en: 'business hours', ja: '営業時間' },
  withinHours: { en: 'within business hours', ja: '営業時間内' },
  outsideHours: { en: 'outside business hours', ja: '営業時間外' },
  allowWord: { en: 'Allow', ja: '許可' },
  denyWord: { en: 'Deny', ja: '拒否' },
  failedWord: { en: 'Error', ja: 'エラー' },
  evaluating: { en: 'evaluating…', ja: '評価中…' },
  splitHere: { en: 'The engines disagree at %1.', ja: '%1 ではエンジン間で判定が分かれている。' },
  cannotExpress: {
    en: '%1 cannot express “%2”. %3',
    ja: '%1 は「%2」を表現できない。%3',
  },
  clashGeneric: {
    en: 'None of the engines declared this rule impossible to express, so the disagreement points at a bug in how this page wrote the rule for one of them.',
    ja: 'どのエンジンもこのルールを表現不能とは申告していないため、この不一致は、このページがいずれかのエンジン向けに書いたルールの誤りを示している。',
  },
  verdictSummary: { en: '%1: %2', ja: '%1: %2' },

  mapHeading: { en: 'Every request at this stage', ja: 'このステージの全リクエスト' },
  mapLede: {
    en: 'All %1 requests the scenario can produce: %2 people × %3 actions × %4 documents × %5 hours, the hours either side of each edge of business hours. A filled square is allow. Columns where the engines disagree are marked in red, and the engine in the minority is outlined. Select a square to ask that question above.',
    ja: 'シナリオで起こりうる %1 通りのリクエスト (人 %2 × 操作 %3 × 文書 %4 × 時刻 %5) を評価した。時刻は営業時間の両端とその前後である。塗りつぶしは許可を表す。判定が分かれた列は赤で示し、少数派のエンジンを枠で囲む。マスを選ぶと、その問いが上のチャートに入る。',
  },
  mapShow: { en: 'Show all %1 requests', ja: '%1 通りをすべて表示' },
  mapSubject: { en: 'as %1', ja: '%1 として' },
  keyAllow: { en: 'allowed', ja: '許可' },
  keyDeny: { en: 'denied', ja: '拒否' },
  keyClash: { en: 'engines disagree', ja: '判定が分かれた' },
  keyOutlier: { en: 'the minority answer', ja: '少数派の判定' },
  keySelected: { en: 'the question above', ja: '上で選択中の問い' },
  tallyClean: {
    en: 'Every engine gives the same answer to all %1 requests.',
    ja: '%1 通りすべてで全エンジンの判定が一致した。',
  },
  tallyCleanPartial: {
    en: 'The %1 of %2 engines loaded so far agree on all %3 requests.',
    ja: '読み込み済みの %1 / %2 エンジンは、%3 通りすべてで判定が一致している。',
  },
  tallyClash: {
    en: 'of %1 requests get different answers.',
    ja: '/ %1 通りで判定が分かれた。',
  },

  tallyWhere: {
    en: 'The splits: %1.',
    ja: '分かれたのは %1。',
  },
  tallyAt: { en: '%1 at %2', ja: '%1 (%2)' },

  graphHeading: { en: 'How the ReBAC models reach their answer', ja: 'ReBAC モデルの判定過程' },
  graphLede: {
    en: 'Zanzibar treats permission as reachability: the question is whether a path of relationship tuples leads from the user to the relation. When a path grants the question above, it is drawn in ink; when nothing grants it, no path is.',
    ja: 'Zanzibar は権限を到達可能性として扱い、ユーザーから関係までタプルの経路が繋がるかを問う。上で選択中の問いを許可した経路があれば濃く描き、なければ何も濃くしない。',
  },
  graphLedeBefore: {
    en: 'Until the business-hours rule is added at stage 3, the two models are the same.',
    ja: '営業時間のルールを足すステージ3までは、2つのモデルは同じである。',
  },
  graphLedeHours: {
    en: 'From here, editor means (owner or folder admin) and within_hours, and within_hours holds only during business hours. The classic model has nowhere to put the hour. With conditions, each document gets one more tuple, user:* (every user) within_hours, which holds only while its business_hours condition is true; it is drawn in red when it fails.',
    ja: 'ここからは、editor であるには (所有者またはフォルダ管理者) かつ within_hours が要り、within_hours は営業時間中だけ成り立つ。古典的なモデルには時刻を置く場所がない。condition 付きのモデルでは、文書ごとに user:* (全ユーザー) が within_hours であるというタプルを1本足す。このタプルは business_hours の条件が真の間だけ成立する。偽のときは赤で描く。',
  },
  scrollHint: {
    en: 'Scroll sideways to see the whole graph →',
    ja: '横にスクロールするとグラフ全体が見える →',
  },
  scrollHintMap: {
    en: 'Scroll sideways to see every request →',
    ja: '横にスクロールするとすべてのリクエストが見える →',
  },
  scrollHintTable: {
    en: 'Scroll sideways to see every rule →',
    ja: '横にスクロールするとすべてのルールが見える →',
  },
  graphAlt: { en: 'Relationship tuples and the path walked', ja: '関係タプルのグラフと探索経路' },
  variantClassic: {
    en: 'Zanzibar-style, no conditions',
    ja: 'Zanzibar 型 (condition なし)',
  },
  variantConditions: {
    en: 'With conditions (OpenFGA v1.4, 2023)',
    ja: 'condition 付き (OpenFGA v1.4, 2023年)',
  },
  graphReached: { en: 'Reached %1.', ja: '%1 に到達した。' },
  graphNotReached: { en: 'No path to %1.', ja: '%1 への経路がない。' },
  conditionFalse: { en: 'false at %1', ja: '%1 では偽' },
  conditionTrue: { en: 'true at %1', ja: '%1 では真' },
  traceLabel: { en: 'Check trace', ja: 'check のトレース' },

  matrixHeading: { en: 'What each engine can say', ja: '各エンジンが表現できること' },
  matrixLede: {
    en: 'Whether each engine can write each rule naturally, or only by forcing it.',
    ja: '各エンジンが各ルールを自然に書けるか、無理をすれば書けるか。',
  },
  repNative: { en: 'Fits the language', ja: '自然に書ける' },
  repAwkward: { en: 'Possible but forced', ja: '書けるが不自然' },
  repImpossible: { en: 'Cannot be expressed', ja: '表現できない' },

  projHeading: {
    en: 'The same rules, as each engine writes them',
    ja: '同じルールを各エンジンの言語で',
  },
  projLede: {
    en: 'The rules in force at this stage, as each engine needs them written.',
    ja: 'このステージで有効なルールを、各エンジンが必要とする形で書いたもの。',
  },
  emptyAtStage: { en: '(empty at this stage)', ja: '(このステージでは空)' },
  lineCount: { en: '%1 lines', ja: '%1 行' },

  editHeading: { en: 'Edit the Rego policy', ja: 'Rego ポリシーを編集する' },
  editLede: {
    en: 'This is the Rego policy for the stage selected above, compiled by OPA in your browser. Change it and every request is evaluated again and compared with the original.',
    ja: '上で選んだステージの Rego ポリシーを、OPA がブラウザ内でコンパイルする。書き換えると全リクエストを評価し直し、元のポリシーとの判定差を示す。',
  },
  editTry: {
    en: 'For example, change both 18s (one in each edit rule) to 20, and see which requests change. Change only one, and only the requests that rule covers move. The 72 requests use only 08, 09, 17 and 18, so the change shows up at 18:00.',
    ja: 'たとえば、2つの edit ルールにある 18 を両方とも 20 に変えると、どのリクエストの判定が変わるかが分かる。片方だけ変えると、そのルールが扱うリクエストだけが変わる。72 通りの時刻は 08・09・17・18 時だけなので、変化は 18:00 に現れる。',
  },
  editTryLater: {
    en: 'The rules at this stage do not read the clock yet. From stage 3 there is an exercise here: changing when business hours end.',
    ja: 'このステージのルールはまだ時刻を読まない。ステージ3からは、ここで営業時間の終了時刻を変える演習ができる。',
  },
  labNext: {
    en: 'Go to stage %1 and read this chapter again ↑',
    ja: 'ステージ%1に進んでこの章を読み直す ↑',
  },
  stageAgreeShort: { en: 'agree', ja: '一致' },
  editLabel: { en: 'policy.rego', ja: 'policy.rego' },
  editReset: { en: 'Reset', ja: '元に戻す' },
  editWaiting: {
    en: 'Waiting for the OPA module to load…',
    ja: 'OPA モジュールを読み込み中…',
  },
  editFailed: { en: 'OPA rejected the policy:', ja: 'OPA がポリシーを受け付けなかった:' },
  editSame: {
    en: 'Same decision as the shipped policy on all %1 requests.',
    ja: '%1 件すべてで元のポリシーと同じ判定になった。',
  },
  editDiff: {
    en: '%1 of %2 requests now get a different decision:',
    ja: '%2 件中 %1 件で判定が変わった:',
  },
  editMore: { en: '…and %1 more', ja: '…ほか %1 件' },

  rulesHeading: { en: 'The four rules', ja: '4つのルール' },
  rulesLede: {
    en: 'Owner and Folder admin follow stored relationships, the ReBAC kind of rule. Business hours reads the request and Public reads a flag on the document, the ABAC kind. Anything these rules do not allow is denied: no rule mentions delete, so every delete is refused, and alice cannot even view her own design-doc, because it is not public and no rule lets an owner view.',
    ja: '所有者とフォルダ管理者は保存された関係を辿るルールで、ReBAC の系統にあたる。営業時間はリクエストを、公開は文書のフラグを読むルールで、ABAC の系統にあたる。これらのルールが許可しないものはすべて拒否される。delete に触れるルールはないので削除はすべて拒否され、alice は自分の design-doc を閲覧することさえできない。公開されておらず、所有者に閲覧を許すルールもないからである。',
  },
  casesHeading: { en: 'The same rules, in production', ja: '同じルールを本番で使っている例' },
  casesLede: {
    en: 'Each rule on this page is a small copy of a problem a real company wrote about. “Play this” runs the matching moment in chapter %1; what the company faced, how it solved it, the code and the sources are under each card’s details.',
    ja: 'このページの各ルールは、実在の企業が書き残した問題の縮小版である。「再生する」を押すと %1 章で対応する場面を流す。何に困りどう解いたか、コード、出典は各カードの「詳細と出典」にある。',
  },
  casesTry: { en: 'Play this', ja: '再生する' },
  casesSource: { en: 'Source:', ja: '出典:' },
  labHeading: { en: 'The lab: add the rules one at a time', ja: 'ラボ: ルールを1つずつ足していく' },
  labLede: {
    en: 'The lab opens at stage 3, where the Business hours rule arrives and the engines first split. Stage 1 has the Owner rule alone and stage 2 adds Folder admin; go back to either and every engine agrees. Each stage adds one rule, and everything below is recomputed. Before you open stage 4, guess whether its rule will split them further.',
    ja: 'ラボはステージ3から始まる。営業時間のルールが加わり、エンジンの答えが初めて分かれるステージである。ステージ1は所有者のルールだけ、ステージ2はそこにフォルダ管理者を足したもので、どちらに戻っても全エンジンの答えが一致する。ステージごとにルールが1つ増え、以下がすべて再計算される。ステージ4を開く前に、そのルールで答えがさらに分かれるかを予想してみてほしい。',
  },
  journeyHeading: { en: 'Follow one request', ja: '1つのリクエストを追いかける' },
  journeyLede: {
    en: 'Pick a moment and watch one request go into every engine, and see what each one is actually handed. All four rules are in force here. The request also says whether the user signed in with multi-factor authentication (MFA); no rule reads it, so it never changes an answer.',
    ja: '場面を選ぶと、1つのリクエストが各エンジンに何として渡るかを順に再生する。ここでは4つのルールがすべて有効になっている。リクエストには多要素認証 (MFA) でログインしたかどうかも入っているが、それを読むルールはないため答えには影響しない。',
  },
  journeyScenes: { en: 'Moments', ja: '場面' },
  journeyRequest: { en: 'The request', ja: 'リクエスト' },
  journeyNoSlot: { en: 'no slot for it in this call', ja: 'この呼び出しには入れる場所がない' },
  journeyReplay: { en: 'Replay', ja: 'もう一度再生' },
  journeyBack: { en: 'Back', ja: '戻る' },
  journeyNext: { en: 'Next', ja: '次へ' },
  journeyBeat: { en: 'Step %1 of %2:', ja: '%1 / %2:' },
  journeyAgree: {
    en: 'All %2 engines answer %1.',
    ja: '%2 つのエンジンすべてが「%1」と答えた。',
  },
  journeyAgreeRan: {
    en: 'The %2 engines that ran all answer %1.',
    ja: '実行できた %2 つのエンジンはすべて「%1」と答えた。',
  },
  journeyAgreePartial: {
    en: 'The %2 of %3 engines that have loaded all answer %1.',
    ja: '読み込めた %2 / %3 エンジンはすべて「%1」と答えた。',
  },
  journeyDefaultDeny: {
    en: 'No rule allows this request, so default deny decides it.',
    ja: 'このリクエストを許可するルールがないため、デフォルト拒否で決まる。',
  },
  journeyTie: {
    en: 'The engines split evenly, so none of them can be called the odd one out.',
    ja: '判定がちょうど半々に分かれたため、どちらが少数派とも言えない。',
  },
  journeySplitMany: {
    en: 'The engines split: %1 answer %2.',
    ja: '判定が分かれた。%1 が「%2」と答えている。',
  },
  journeyFailed: {
    en: 'Not counted, because they failed to run: %1.',
    ja: '%1 は実行に失敗したため数えていない。',
  },
  journeySplit: {
    en: 'The engines split: %1 alone answers %2.',
    ja: '判定が分かれた。%1 だけが「%2」と答えている。',
  },
  journeyDropped: {
    en: 'The hour (%1) never reached it. A classic Zanzibar check is check(user, relation, object), and none of the three can hold a time of day, so the business-hours rule cannot be written there at all.',
    ja: '時刻 (%1) がそもそも届いていない。古典的な Zanzibar の check は check(user, relation, object) の3引数で、どれにも時刻を入れられないため、営業時間のルールはこのモデルでは記述できない。',
  },

  footer: {
    en: 'Cedar runs through its official WebAssembly bindings, Rego by compiling OPA itself to js/wasm, and Casbin as its TypeScript implementation. Both ReBAC models are a teaching reimplementation of the Zanzibar check algorithm, not OpenFGA itself. Portraits: Open Peeps by Pablo Stanley (CC0 1.0).',
    ja: 'Cedar は公式の WebAssembly バインディング、Rego は OPA 本体を js/wasm にビルドしたもの、Casbin は TypeScript 実装で動かしている。2つの ReBAC モデルは Zanzibar の check アルゴリズムを教材用に再実装したもので、OpenFGA そのものではない。人物イラスト: Open Peeps (Pablo Stanley, CC0 1.0)。',
  },
  source: { en: 'Source on GitHub', ja: 'GitHub のソース' },
} satisfies Record<string, L>;

/**
 * One line per kind of engine, shown before anything else. Each line has to be visible in
 * the lab: Cedar's typed entities and Rego's JSON in the sources, Casbin's table and
 * matcher in policy.csv and model.conf, ReBAC's paths in the relationship graph.
 */
export const VERDICT: { engines: string[]; name?: string; line: L }[] = [
  {
    engines: ['rego'],
    line: {
      en: 'a general-purpose decision engine over any JSON',
      ja: '任意の JSON を扱う汎用の判定エンジン',
    },
  },
  {
    engines: ['cedar'],
    line: {
      en: 'a typed authorization language, deliberately limited',
      ja: '意図的に機能を絞った、型のある認可専用言語',
    },
  },
  {
    engines: ['casbin'],
    line: {
      en: 'a library you embed: rules as a table, plus a matcher',
      ja: 'アプリに組み込むライブラリ。ルールは表と matcher で書く',
    },
  },
  {
    engines: ['rebac', 'rebac-cond'],
    name: 'ReBAC',
    line: {
      en: 'a database of relationships: permission is a path through them',
      ja: '関係のデータベース。経路が繋がれば許可になる',
    },
  },
];

export const JOURNEY_FIELD = {
  subject: { en: 'who', ja: '誰が' },
  action: { en: 'does', ja: '何を' },
  resource: { en: 'to', ja: 'どれに' },
  hour: { en: 'when', ja: 'いつ' },
} satisfies Record<string, L>;

export const JOURNEY_PHASE = {
  ask: { en: 'someone asks', ja: '誰かが操作しようとする' },
  pack: { en: 'each engine is handed its own call', ja: '各エンジン向けの呼び出しに詰め直す' },
  decide: { en: 'each engine works it out', ja: '各エンジンが判定する' },
  verdict: { en: 'the answers land', ja: '答えが出る' },
} satisfies Record<string, L>;

/** What each rule's answer depends on, in plain words. */
export const RULE_BASIS = {
  R1: { en: 'a stored relationship: the owner', ja: '保存された関係: owner' },
  R2: {
    en: 'a chain of relationships: document → folder → admin',
    ja: '関係の連鎖: document → folder → admin',
  },
  R3: {
    en: 'the moment of the request, stored nowhere',
    ja: 'リクエストの時刻。どこにも保存されていない',
  },
  R4: { en: 'a flag on the document: isPublic', ja: '文書のフラグ: isPublic' },
} satisfies Record<string, L>;

/** Fill %1, %2 … placeholders. */
export function fill(s: string, ...args: (string | number)[]): string {
  return s.replace(/%(\d)/g, (_, i) => String(args[Number(i) - 1] ?? ''));
}

/**
 * Copy for the chapters that teach the basics before the comparison starts.
 *
 * Definitions follow primary sources: NIST CSRC glossary (authentication, authorization,
 * RBAC from SP 800-53r5, ABAC from SP 800-162, PDP / PEP), the OWASP Authorization Cheat
 * Sheet, the Zanzibar paper (USENIX ATC 2019, tuple grammar and Check), OpenFGA's
 * authorization-concepts and conditions pages, SpiceDB's caveats page, and the AuthZEN
 * Authorization API 1.0 (context as "the environment of the access evaluation request").
 */
export const GUIDE = {
  toc: { en: 'Contents', ja: '目次' },
  readFromTop: {
    en: 'No background in authorization needed. Read from the top: each chapter uses only what the ones before it explained.',
    ja: '認可の前提知識は必要ない。各章は、それより前の章で説明した内容だけを前提にしている。',
  },

  primerHeading: { en: 'What authorization is', ja: '認可とは何か' },
  primerAuthn: {
    en: 'Authentication checks who someone is: a password, a passkey, “Sign in with Google”. Authorization comes after it and decides what that someone may do. This page is only about the second.',
    ja: '認証 (authentication) は「相手が誰か」を確かめる。パスワード、パスキー、「Google でログイン」がそれにあたる。認可 (authorization) はその後に来て、「その人が何をしてよいか」を決める。このページが扱うのは後者だけである。',
  },
  primerWhy: {
    en: 'Getting it wrong is the most common serious flaw in web apps: broken access control is first in the OWASP Top 10 (2025). The classic case is a URL like /accounts/901. Change the number to 523, and if nothing checks, you are looking at someone else’s account.',
    ja: 'Web アプリの深刻な欠陥で一番多いのが認可の誤りである。OWASP Top 10 (2025年版) では「アクセス制御の不備」が1位である。典型例は /accounts/901 のような URL で、番号を 523 に変えたとき何も確かめていなければ、他人のアカウントが見えてしまう。',
  },
  primerQuestion: {
    en: 'Every authorization check is one question with the same four parts:',
    ja: '認可の判定は、毎回同じ4つの要素からなる1つの問いである。',
  },
  primerWho: { en: 'who', ja: '誰が' },
  primerDoes: { en: 'wants to do what', ja: '何を' },
  primerTo: { en: 'to which thing', ja: 'どれに' },
  primerWhen: { en: 'under what circumstances', ja: 'どんな状況で' },
  primerFlowApp: { en: 'Your app', ja: 'アプリ' },
  primerFlowAsk: { en: 'asks', ja: '問い合わせる' },
  primerFlowEngine: { en: 'Authorization engine', ja: '認可エンジン' },
  primerFlowRules: { en: 'the rules (the policy)', ja: 'ルール (ポリシー)' },
  primerFlowFacts: {
    en: 'the stored facts (who owns what)',
    ja: '保存された事実 (誰が何の所有者か)',
  },
  primerFlowAnswer: { en: 'allow or deny', ja: '許可 / 拒否' },
  primerPep: {
    en: 'Your app is the policy enforcement point (PEP): it asks before every action and refuses when told no. The engine is the policy decision point (PDP): it only decides. The asking has to happen on the server, on every request. Hiding a button in the UI stops no one who sends the request directly.',
    ja: 'アプリは PEP (policy enforcement point) で、操作のたびに問い合わせ、拒否と言われたら実行しない。エンジンは PDP (policy decision point) で、判定だけを行う。問い合わせはサーバー側で、リクエストごとに行う。UI のボタンを隠しても、リクエストを直接送る相手は止められない。',
  },
  primerThree: {
    en: 'The engine answers from three things only: the rules it was given, the facts it has stored, and the question itself. Something that is in none of the three cannot change the answer.',
    ja: 'エンジンが答えの材料にできるのは3つだけである。与えられたルール、保存している事実、そして問いそのもの。この3つのどれにも入っていない情報は、答えを変えられない。',
  },
  primerDeny: {
    en: 'Every engine on this page says no unless a rule says yes (default deny), and the rules grant only what each person needs (least privilege).',
    ja: 'このページのエンジンは、どれも「許可するルールがなければ拒否」で動く (デフォルト拒否)。ルールは各人に必要な分だけを許可する (最小権限)。',
  },
  primerModels: {
    en: 'Three families of access control come up again and again:',
    ja: 'アクセス制御の考え方には、よく出てくる3つの系統がある。',
  },
  modelRbac: {
    en: 'permissions come with a role. Give someone the editor role, and they get what editors get.',
    ja: '権限はロールに付く。誰かに editor ロールを与えれば、editor の権限が付いてくる。',
  },
  modelAbac: {
    en: 'the decision reads attributes of the person and of the resource, and conditions of the environment, such as the time of day.',
    ja: '人やリソースの属性と、時刻のような環境の条件を読んで判定する。',
  },
  modelRebac: {
    en: 'the decision follows relationships, such as “owner of” or “in folder”, like paths through a graph.',
    ja: '「owner である」「フォルダに入っている」といった関係を、グラフの経路のように辿って判定する。',
  },

  worldHeading: { en: 'The setting: a small office', ja: '舞台: 小さな会社' },
  worldLede: {
    en: 'People: %1. Folders: %2. Documents: %3. These are the stored facts every engine is given, one per line. A ReBAC engine stores each line as a relationship tuple: user:alice, owner, document:design-doc.',
    ja: '登場するのは%1人、フォルダ%2つ、文書%3つ。各エンジンに与える「保存された事実」を1行に1つずつ並べる。ReBAC のエンジンは各行を関係タプルとして保存する。例: user:alice, owner, document:design-doc。',
  },
  factOwner: { en: '%1 is the owner of %2', ja: '%1 は %2 の所有者' },
  factAdmin: { en: '%1 is an admin of %2', ja: '%1 は %2 の管理者' },
  factIn: { en: '%1 is in %2', ja: '%1 は %2 に入っている' },
  factPublic: { en: '%1 is public', ja: '%1 は公開されている' },
  factPrivate: { en: '%1 is not public', ja: '%1 は公開されていない' },
  factHours: {
    en: 'Business hours are 09:00 to 17:59.',
    ja: '営業時間は 9:00 から 17:59 まで。',
  },
  notStoredHead: { en: 'Not on the list:', ja: 'この一覧にないもの:' },
  notStored: {
    en: 'what time it is when someone asks. Nobody stores that. It exists only in the question.',
    ja: '誰かが操作しようとした時刻。これは誰も保存していない。問いの中にしかない。',
  },
  legendUser: { en: 'person', ja: '人' },
  legendAction: { en: 'action or relation', ja: '操作・関係' },
  legendObject: { en: 'document or folder', ja: '文書・フォルダ' },
  legendContext: { en: 'request context', ja: 'context (リクエストの状況)' },

  rosterHeading: { en: 'The five engines', ja: '5つのエンジン' },
  rosterLede: {
    en: 'Where each one comes from, and the shape its rules take.',
    ja: '各エンジンの出どころと、ルールの書き方。',
  },
  rosterFrom: { en: 'From', ja: '出自' },
  rosterHow: { en: 'How rules are written', ja: 'ルールの書き方' },

  nextRule: { en: 'Add the next rule: %1', ja: '次のルールを足す: %1' },
  allRules: {
    en: 'All four rules are in force. The next chapter follows single requests through every engine with all of them.',
    ja: '4つのルールがすべて有効になった。次の章では、この4つのもとで個々のリクエストが各エンジンをどう通るかを追う。',
  },

  takeHeading: { en: 'What to take away', ja: 'まとめ' },
  take1: {
    en: 'Three of the four rules use facts that can be stored ahead of time. On those, all five engines agree: stages 1 and 2 have no disagreement at all, and every disagreement on this page is about the hour.',
    ja: '4つのルールのうち3つは、前もって保存できる事実を使う。それらについては5つのエンジンすべての答えが一致する。ステージ1と2では不一致が1件もなく、このページで起きる不一致はすべて時刻をめぐるものである。',
  },
  take2: {
    en: 'An engine can only weigh what its question carries. The hour reaches %1. It never reaches %2, so the business-hours rule cannot be written there at all; the app would have to check the hour itself before asking.',
    ja: 'エンジンは、問いに入っているものしか判断材料にできない。時刻は %1 には届く。%2 には届かないため、営業時間のルールはそこではそもそも書けない。アプリが問い合わせる前に自分で時刻を確かめるしかない。',
  },
  take3: {
    en: 'Some rules can be written only by forcing them: %1.',
    ja: '書けはするが無理をしているもの: %1。',
  },
  takeShape: {
    en: 'Cedar and Rego give the same answers here but are built differently. Cedar limits its language on purpose, so a policy can be checked against a schema (a declaration of which entity types and attributes exist) before it runs, and analyzed by tools. Rego accepts any JSON and can express almost anything, and a misspelled field is not an error: the rule just stops matching, and the request is denied without a word.',
    ja: 'Cedar と Rego はここでは同じ答えを出すが、作りは違う。Cedar は言語を意図的に絞っており、ポリシーを実行前にスキーマ (どの entity 型と属性があるかの宣言) で検査でき、ツールで解析できる。Rego は任意の JSON を受け取り、ほぼ何でも書ける。そのぶん、フィールド名の綴りを誤ってもエラーにはならない。ルールが成立しなくなり、何も言わずに拒否される。',
  },
  take4: {
    en: 'Classic Zanzibar answers every check from stored tuples alone, so a fact that is not stored, such as the time of the request, has no place in it. Conditions are how ReBAC later made room for facts that are not stored: relationships still say who, and a condition checked against the request’s context says when. OpenFGA calls them conditions; SpiceDB calls them caveats.',
    ja: '古典的な Zanzibar は、保存したタプルだけから check に答える。リクエストの時刻のように保存されない事実は、入る場所がない。保存されない事実を扱えるようにしたのが、のちに加わった condition である。「誰か」は今まで通り関係が決め、「いつか」はリクエストの context に対して評価する condition が決める。OpenFGA では condition、SpiceDB では caveat と呼ぶ。',
  },
  takeTest: {
    en: 'Test policies the way you test code. This page runs every request through every engine and through a plain reading of the four rules, and the build fails on any difference it does not expect.',
    ja: 'ポリシーはコードと同じようにテストする。このページは全リクエストを全エンジンと、4つのルールを素直に書き下した判定に通し、想定外の差が1つでもあればビルドを失敗させている。',
  },
  take5: {
    en: 'When choosing: if your rules are mostly about who is related to what (sharing, folders, teams), a ReBAC engine models them directly. If they depend on the request itself (time, device, network), you need an engine whose question has room for context, or ReBAC with conditions.',
    ja: '選ぶときの目安: ルールの大半が「誰が何とどういう関係か」(共有、フォルダ、チーム) なら、ReBAC がそのまま表せる。リクエストそのもの (時刻、端末、ネットワーク) に依存するなら、問いに context を入れられるエンジンか、condition 付きの ReBAC が必要になる。',
  },

  casesMore: { en: 'Details and sources', ja: '詳細と出典' },

  glossHeading: { en: 'Glossary', ja: '用語集' },
  glossLede: {
    en: 'The words this page uses, in the sense it uses them.',
    ja: 'このページで使う言葉と、ここでの意味。',
  },
  glossShow: { en: 'Show all %1 terms', ja: '%1 語をすべて表示' },
  glossary: [
    {
      term: { en: 'Authentication', ja: '認証 (authentication)' },
      def: {
        en: 'Verifying who a user, process or device is.',
        ja: 'ユーザー、プロセス、デバイスが誰であるかを確かめること。',
      },
    },
    {
      term: { en: 'Authorization', ja: '認可 (authorization)' },
      def: {
        en: 'The decision to permit or deny a subject access to something.',
        ja: 'サブジェクトに対象へのアクセスを許可するか拒否するかの決定。',
      },
    },
    {
      term: { en: 'Policy', ja: 'ポリシー (policy)' },
      def: {
        en: 'The rules an engine evaluates, written in that engine’s own language.',
        ja: 'エンジンが評価するルール。エンジンごとの言語で書く。',
      },
    },
    {
      term: { en: 'Subject (principal, user)', ja: 'サブジェクト (principal, user)' },
      def: {
        en: 'Who is asking. Cedar calls it the principal; Zanzibar calls it the user.',
        ja: '操作しようとしている主体。Cedar では principal、Zanzibar では user と呼ぶ。',
      },
    },
    {
      term: { en: 'Action and relation', ja: 'アクション と リレーション' },
      def: {
        en: 'What the subject wants to do. Zanzibar asks about a relation (editor) rather than an action (edit); this page maps each action to a relation.',
        ja: 'サブジェクトがしたいこと。Zanzibar は action (edit) ではなく relation (editor) を問う。このページでは各 action を relation に対応づけている。',
      },
    },
    {
      term: { en: 'Resource (object)', ja: 'リソース (object)' },
      def: {
        en: 'The thing being acted on: here, a document.',
        ja: '操作される対象。このページでは文書。',
      },
    },
    {
      term: { en: 'Context', ja: 'context (コンテキスト)' },
      def: {
        en: 'Facts about the request itself, such as the time it is made. They are stored nowhere and arrive with the question.',
        ja: 'リクエストそのものに関する事実。いつ操作しようとしたか、など。どこにも保存されず、問いと一緒に届く。',
      },
    },
    {
      term: { en: 'RBAC (role-based access control)', ja: 'RBAC (ロールベース)' },
      def: {
        en: 'Access granted through roles: a user takes on a role, and the role carries the permissions.',
        ja: 'ロールを通じてアクセスを与える方式。ユーザーがロールを持ち、権限はロールに付く。',
      },
    },
    {
      term: { en: 'ABAC (attribute-based access control)', ja: 'ABAC (属性ベース)' },
      def: {
        en: 'Decisions from attributes of the subject and the object, environment conditions, and policies written in terms of them.',
        ja: 'サブジェクトと対象の属性、環境の条件、それらで書かれたポリシーから判定する方式。',
      },
    },
    {
      term: { en: 'ReBAC (relationship-based access control)', ja: 'ReBAC (関係ベース)' },
      def: {
        en: 'Decisions from relationships between users and objects, and between objects themselves.',
        ja: 'ユーザーと対象の関係、対象どうしの関係から判定する方式。',
      },
    },
    {
      term: { en: 'Relationship tuple', ja: '関係タプル (relationship tuple)' },
      def: {
        en: 'One stored relationship: a user, a relation and an object, as in user:alice, owner, document:design-doc. The Zanzibar paper writes the same thing as document:design-doc#owner@user:alice.',
        ja: '保存された関係1つ分。ユーザー・関係・対象の3つからなる。例: user:alice, owner, document:design-doc。Zanzibar の論文では同じものを document:design-doc#owner@user:alice と書く。',
      },
    },
    {
      term: { en: 'Condition (caveat)', ja: 'condition (caveat)' },
      def: {
        en: 'An expression attached to a relationship tuple and evaluated against the request’s context at check time. OpenFGA calls it a condition, SpiceDB a caveat.',
        ja: '関係タプルに付ける式で、check の時点でリクエストの context に対して評価する。OpenFGA では condition、SpiceDB では caveat と呼ぶ。',
      },
    },
    {
      term: { en: 'Default deny', ja: 'デフォルト拒否 (default deny)' },
      def: {
        en: 'When no rule allows a request, the answer is deny. Cedar and the ReBAC models work this way by design. In Rego the policy declares it (default allow := false), and in Casbin the policy effect does.',
        ja: '許可するルールが1つもなければ拒否になること。Cedar と ReBAC は設計としてそう動く。Rego ではポリシーで宣言し (default allow := false)、Casbin では policy effect で決める。',
      },
    },
    {
      term: { en: 'PDP and PEP', ja: 'PDP と PEP' },
      def: {
        en: 'The policy decision point decides (every engine on this page is one). The policy enforcement point asks it and acts on the answer: your app, a gateway, a proxy.',
        ja: 'PDP (policy decision point) は判定する側で、このページのエンジンはどれもこれにあたる。PEP (policy enforcement point) は PDP に問い合わせ、答えに従って実際にアクセスを許可・遮断する側。アプリ、ゲートウェイ、プロキシなど。',
      },
    },
  ] satisfies { term: L; def: L }[],
};
