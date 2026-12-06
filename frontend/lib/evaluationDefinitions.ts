export type Direction = "higher" | "lower" | "target";
export type Thresholds = [number, number, number, number];
export type Sector = "general" | "bank" | "insurance" | "reit";
export type Rule = { direction: Direction; thresholds: Thresholds; target?: number };
export type MetricDefinition = {
  name: string;
  unit: string;
  meaning: string;
  formula: string;
  why: string;
  caution: string;
  sectorNote: string;
  rule?: Rule;
  recommended?: number;
  excluded?: Sector[];
};
const higher = (...thresholds: Thresholds): Rule => ({ direction: "higher", thresholds });
const lower = (...thresholds: Thresholds): Rule => ({ direction: "lower", thresholds });
const target = (value: number, ...thresholds: Thresholds): Rule => ({ direction: "target", thresholds, target: value });
const generalCaution = "単一指標で判断せず、時系列と同業他社を確認します。";
const generalSector = "事業構造や会計基準が近い銘柄との比較を優先します。";
function metric(name: string, unit: string, meaning: string, formula: string, rule?: Rule, recommended?: number, why = "極端な水準を識別するためのFinLensの暫定的な目安です。", options: Partial<Pick<MetricDefinition, "caution" | "sectorNote" | "excluded">> = {}): MetricDefinition {
  return { name, unit, meaning, formula, rule, recommended, why, caution: generalCaution, sectorNote: generalSector, ...options };
}
const nonFinancial: Sector[] = ["bank", "insurance", "reit"];
const noFinancial = { excluded: nonFinancial, sectorNote: "銀行・保険は規制資本、REITはLTVやFFOを優先します。" };
const reference = (name: string, unit: string, meaning: string, formula: string, caution = generalCaution) =>
  metric(name, unit, meaning, formula, undefined, undefined, "高低だけでは良否を決められないため、一律の推奨値と星基準を設けていません。", { caution });

export const metrics = {
  price: reference("株価", "", "1株の取引価格", "最新の終値"),
  previousClose: reference("前日終値", "", "前営業日の取引終了時の価格", "前営業日の終値"),
  change: reference("前日比", "%", "前日終値からの価格変化", "(終値 ÷ 前日終値 − 1) × 100"),
  marketCap: metric("時価総額", "億円", "株式市場での企業規模（円換算）", "株価 × 発行済株式数 ÷ 1億", higher(20, 50, 100, 1000), 100, "100億円を規模と流動性の粗い足切りに使います。"),
  volume: reference("出来高", "株", "期間内に取引された株数", "期間内の約定株数の合計"),
  per: metric("株価収益率（PER）", "倍", "株価に対する1株利益の倍率", "株価 ÷ EPS", lower(12, 18, 25, 35), 12, "利益に対する価格が同程度の収益性の銘柄より高い候補を絞ります。", { excluded: ["reit"], sectorNote: "REITでは減価償却の影響を避けるためP/FFOを優先します。銀行・保険は同業の利益水準と比較します。", caution: "赤字やゼロ利益、特殊要因で膨らんだ利益に注意します。" }),
  pbr: metric("株価純資産倍率（PBR）", "倍", "純資産に対する株価の倍率", "株価 ÷ 1株純資産", lower(1.3, 1.8, 2.5, 4), 1.3, "純資産に対する価格を絞り、ROEと併用して低収益による割安を確認します。", { excluded: ["reit"], sectorNote: "銀行・保険では資産内容も確認し、REITはNAV倍率を優先します。" }),
  roe: metric("自己資本利益率（ROE）", "%", "自己資本から利益を得る効率", "純利益 ÷ 平均自己資本 × 100", higher(0, 4, 7, 15), 7, "一定の資本効率を確保し、低PBRだけで採用するのを防ぎます。", { excluded: ["reit"], sectorNote: "銀行・保険は同業比較を優先します。REITは分配・FFOを優先します。", caution: "借入や自己資本の減少だけで上昇する場合があります。" }),
  roa: metric("総資産利益率（ROA）", "%", "総資産を使った収益効率", "純利益 ÷ 平均総資産 × 100", higher(0, 1, 3, 7), 3, "総資産に対する利益の下限を確認します。", noFinancial),
  roic: metric("投下資本利益率（ROIC）", "%", "事業に投下した資本からの収益性", "税引後営業利益 ÷ 平均投下資本 × 100", higher(0, 4, 8, 15), 8, "資本コストとの比較前に一定の事業収益性を確認します。", noFinancial),
  evEbitda: metric("企業価値／EBITDA", "倍", "事業利益に対する企業価値の倍率", "企業価値 ÷ EBITDA", lower(7, 10, 15, 22), 10, "負債を含む企業価値を事業利益と比較します。", noFinancial),
  equity: metric("自己資本比率", "%", "総資産のうち自己資本で賄う割合", "自己資本 ÷ 総資産 × 100", higher(15, 25, 35, 55), 35, "一般事業会社の資本余力の目安です。", noFinancial),
  current: metric("流動比率", "%", "短期債務に対する流動資産の余裕", "流動資産 ÷ 流動負債 × 100", higher(70, 100, 120, 160), 120, "短期負債の返済余力を確認します。", noFinancial),
  debt: metric("ネットD/Eレシオ", "倍", "自己資本に対する純有利子負債", "(有利子負債 − 現預金) ÷ 自己資本", lower(.3, .8, 1.4, 2), .8, "資金調達負担の大きい銘柄を把握します。", noFinancial),
  yield: metric("配当利回り", "%", "株価に対する年間配当", "年間1株配当 ÷ 株価 × 100", higher(0.5, 2, 3.5, 4.5), 3.5, "配当収入の候補を絞るための下限です。", { caution: "株価急落や特別配当でも上昇します。", sectorNote: "REITは分配金利回りとして扱います。" }),
  payout: metric("配当性向", "%", "利益のうち配当に回す割合", "年間1株配当 ÷ EPS × 100", target(35, 8, 25, 42, 65), 60, "60%以下を利益変動時の配当負担の目安にします。", { excluded: ["reit"], sectorNote: "REITは利益の大部分を分配するため一般企業用の上限を適用しません。", caution: "赤字時は評価対象外です。特別配当やFCFも確認します。" }),
  dividendGrowth: metric("前年比増配率", "%", "前年からの1株配当の変化", "(年間1株配当 ÷ 前年1株配当 − 1) × 100", higher(-10, 0, 3, 10), 3),
  streak: metric("連続増配年数", "年", "1株配当が増え続けた年数", "最新年度から連続増配を遡った年数", higher(1, 2, 4, 8), 4),
  cut: metric("過去5年間の減配", "", "直近5回の年度比較での減配の有無", "年間1株配当を連続する6年度間で比較（減配なし＝1）", higher(.2, .4, .6, .8), 1, "一度でも減配した候補を把握し、配当継続性を確認します。"),
  progressive: reference("累進配当方針", "", "維持または増配を掲げる方針", "配当方針の開示区分", "配当方針は将来の支払いを保証しません。"),
  doe: reference("株主資本配当率（DOE）", "%", "株主資本に対する配当の割合", "年間配当総額 ÷ 平均株主資本 × 100"),
  buybacks: reference("自社株買い", "", "自社株の取得金額", "対象年度に実行した株式取得額の合計"),
  buybackYield: metric("自社株買いの時価総額比", "%", "企業規模に対する買い戻し額", "自社株買い額 ÷ 時価総額 × 100", higher(.1, .5, 1, 3), 1, "実行済み買い戻しを企業規模に対して比較します。", { caution: "株式報酬による希薄化や負債調達も確認します。" }),
  revenue: reference("売上高", "", "事業の収益規模", "会計年度の売上・営業収益"),
  operatingProfit: reference("営業利益", "", "本業の利益", "売上高 − 売上原価 − 販売費及び一般管理費"),
  netIncome: reference("純利益", "", "税金等を反映した当期利益", "税引前利益 − 法人税等"),
  eps: reference("1株当たり利益（EPS）", "", "普通株1株に帰属する利益", "普通株に帰属する純利益 ÷ 期中平均株式数"),
  operatingCash: reference("営業キャッシュフロー", "", "営業活動による現金増減", "営業活動のキャッシュイン − キャッシュアウト"),
  investingCash: reference("投資キャッシュフロー", "", "投資活動による現金増減", "投資活動のキャッシュイン − キャッシュアウト"),
  financingCash: reference("財務キャッシュフロー", "", "資金調達・返済・還元による現金増減", "財務活動のキャッシュイン − キャッシュアウト"),
  fcf: reference("フリーキャッシュフロー（FCF）", "", "設備投資後に残る営業キャッシュ", "営業CF − 設備投資額"),
  fcfMargin: metric("フリーキャッシュフロー率", "%", "売上高に対する設備投資後の現金創出", "FCF ÷ 売上高 × 100", higher(-5, 0, 5, 12), 5, "利益と資金創出の乖離を確認します。", noFinancial),
  dividend: reference("1株当たり年間配当", "", "1株の年間配当・分配額", "年度内の1株配当額の合計"),
  growth: metric("売上高前年比", "%", "売上高の成長率", "(売上高 ÷ 前年売上高 − 1) × 100", higher(-10, 0, 3, 10), 3),
  profitGrowth: metric("純利益前年比", "%", "純利益の成長率", "(純利益 ÷ 前年純利益 − 1) × 100", higher(-15, 0, 5, 15), 5, "増益を確認します。", { caution: "前年赤字・ゼロでは評価しません。特別損益に注意します。" }),
  sma5: reference("5期間単純移動平均線", "", "短期の平均価格", "直近5期間の終値の平均"),
  sma25: reference("25期間単純移動平均線", "", "中短期の平均価格", "直近25期間の終値の平均"),
  sma75: reference("75期間単純移動平均線", "", "中期の平均価格", "直近75期間の終値の平均"),
  sma200: reference("200期間単純移動平均線", "", "長期の平均価格", "直近200期間の終値の平均"),
  rsi: metric("相対力指数（RSI）", "", "上昇・下落の勢いの偏り", "100 − 100 ÷ (1 + 14期間の平均上昇幅 ÷ 平均下落幅)", target(50, 5, 15, 25, 35), 50, "極端な過熱・売られ過ぎから離れた水準を基準にします。"),
  macd: reference("移動平均収束拡散指標（MACD）", "", "短期と長期の指数移動平均の差", "12期間EMA − 26期間EMA"),
  signal: reference("MACDシグナル", "", "MACDの変化を平滑化した線", "MACDの9期間EMA"),
  histogram: reference("MACDヒストグラム", "", "MACDとシグナルの乖離", "MACD − シグナル"),
  bbUpper: reference("ボリンジャーバンド上限", "", "直近価格の上側の変動幅", "20期間SMA ＋ 2 × 標準偏差"),
  bbMiddle: reference("ボリンジャーバンド中心", "", "価格変動の中心", "20期間SMA"),
  bbLower: reference("ボリンジャーバンド下限", "", "直近価格の下側の変動幅", "20期間SMA − 2 × 標準偏差"),
  atr: reference("平均真の値幅（ATR）", "", "ギャップを含む平均的な価格変動", "高安値幅と前終値から高安までの絶対差の最大値を14期間で平滑化"),
  atrPct: metric("終値に対するATR", "%", "価格水準を揃えた変動率", "ATR ÷ 終値 × 100", target(2, .5, 1, 2, 4), 2, "小さ過ぎる値幅と大き過ぎる変動の両方を考慮します。"),
  adx: metric("平均方向性指数（ADX）", "", "価格トレンドの強さ", "方向性指数DXの14期間Wilder平滑平均", higher(10, 15, 20, 30), 20, "一定の方向性が出ている局面を識別する目安です。", { caution: "上昇・下落の方向は示しません。" }),
  obv: reference("オンバランス出来高（OBV）", "株", "価格方向に応じた累積出来高", "上昇期の出来高を加え、下落期の出来高を引いた累計"),
  avgVolume: metric("直前20期間平均出来高", "株", "直近の平常時の取引規模", "最新期間を除く20期間の出来高平均", higher(1e4, 5e4, 2e5, 1e6), 2e5, "流動性の低い銘柄を判別する目安です。"),
  volumeRatio: metric("出来高倍率", "倍", "平常時に対する最新の出来高", "最新期間の出来高 ÷ 直前20期間平均出来高", target(1.4, .25, .55, 1, 2), 1.4, "低流動性と極端な出来高急増の双方を考慮します。"),
  support: reference("サポートライン", "", "直近安値に基づく下値の参考水準", "直前20期間の安値の最小値"),
  resistance: reference("レジスタンスライン", "", "直近高値に基づく上値の参考水準", "直前20期間の高値の最大値"),
  cross: reference("ゴールデンクロス／デッドクロス", "", "短期線と中期線の交差", "5期間SMAが25期間SMAを上抜け／下抜け"),
  drawdown: metric("252日高値からの下落率", "%", "約1年の高値からの調整幅", "(1 − 最新終値 ÷ 252日高値) × 100", target(12, 5, 10, 16, 28), 12, "軽い調整と大幅な下落を区別するための目安です。"),
  deviation: metric("25日移動平均乖離率", "%", "終値が25日線から離れている割合", "(終値 ÷ 25日SMA − 1) × 100", target(0, 2, 5, 10, 20), 0, "平均線近辺からの調整か、極端な乖離かを確認します。"),
  turnover: metric("概算売買代金", "億円", "取引金額の概算（円換算）", "終値 × 当日出来高 ÷ 1億", higher(.2, 1, 5, 20), 5, "株数と株価を組み合わせ、取引の厚みを見ます。"),
  relative: metric("20日対市場相対強度", "pt", "指数に対する20日の超過リターン", "銘柄の20日騰落率 − 同市場指数の20日騰落率", higher(-8, -3, 0, 6), 0, "市場全体の変動を差し引いた勢いを見ます。"),
  rr: metric("リスクリワード比", "倍", "上値余地に対する想定下落幅の比率", "(抵抗線 − 終値) ÷ (終値 − 支持線)", higher(.4, .8, 1.5, 2.5), 1.5, "想定利益幅が損失幅を上回る水準を確認します。"),
  event: metric("次回決算までの日数", "日", "想定外の価格変動が起き得る決算までの残日数", "次回予定日 − 基準日", higher(2, 4, 8, 15), 8, "短期取引の保有期間が決算をまたぐリスクを見ます。"),
  creditBuy: reference("信用買い残", "株", "未決済の信用買い建玉", "信用買いの建玉株数合計"),
  creditSell: reference("信用売り残", "株", "未決済の信用売り建玉", "信用売りの建玉株数合計", "積み上がりは弱気相場や踏み上げの双方につながり得ます。"),
  creditRatio: metric("信用倍率", "倍", "信用取引の買い建玉と売り建玉の比", "信用買い残 ÷ 信用売り残", lower(1, 3, 5, 10), 3, "信用買いの偏りを抑える目安です。", { caution: "売り残がゼロなら評価不能です。低倍率だけで上昇を示しません。" }),
  creditBuyChange: metric("信用買い残前週比", "%", "未決済の買い残の増減", "(今週の買い残 ÷ 前週の買い残 − 1) × 100", lower(-10, 0, 5, 15), 0, "買い残の新たな積み上がりを避ける目安です。"),
  creditSellChange: reference("信用売り残前週比", "%", "未決済の売り残の増減", "(今週の売り残 ÷ 前週の売り残 − 1) × 100", "増加だけを買い材料にせず、価格や貸株費用も確認します。"),
  creditDays: metric("信用買い残消化日数", "日", "買い残を平均出来高で割った目安", "信用買い残 ÷ 直前20日平均出来高", lower(2, 5, 9, 15), 5, "買い残が平常時の流動性に対して大きい銘柄を把握します。", { caution: "全出来高が返済に使われるわけではありません。" }),
  creditShare: metric("発行済株式数に対する信用買い残", "%", "発行済株式に占める信用買い建玉", "信用買い残 ÷ 発行済株式数 × 100", lower(.5, 2, 4, 8), 2, "銘柄規模に対する買い残の負担を比較します。", { caution: "浮動株比率が低い銘柄では実際の負担が大きくなり得ます。" }),
  creditTrend4: metric("信用倍率の4週推移", "%", "直近4観測点における倍率の変化", "(最新倍率 ÷ 4週窓の初回倍率 − 1) × 100", lower(-15, -0.01, 5, 15), 0, "直近の信用買い偏重の緩和を確認します。", { caution: "倍率が低下しても、買い残増加と売り残の前週比10%超の増加が重なる場合は星3を上限とします。" }),
  creditTrend13: metric("信用倍率の13週推移", "%", "直近13観測点における倍率の変化", "(最新倍率 ÷ 13週窓の初回倍率 − 1) × 100", lower(-20, -0.01, 8, 20), 0, "短期的な変動と、中期的な改善を区別します。", { caution: "倍率が低下しても、買い残増加と売り残の前週比10%超の増加が重なる場合は星3を上限とします。" }),
  creditImproving: reference("信用倍率の改善傾向", "", "短期と中期の倍率がともに低下しているか", "4週変化率 < 0 かつ 13週変化率 < 0", "倍率が下がっても売り残急増に伴う場合があります。"),
  loanRatio: metric("日証金貸借倍率", "倍", "貸借取引の融資残高と貸株残高の比", "融資残高 ÷ 貸株残高", target(1, .25, .5, .8, 2), 1, "融資または貸株への偏りを把握するための中心値です。", { caution: "取引所の信用倍率とは集計範囲が異なります。" }),
  loan: reference("日証金融資残高", "株", "貸借取引の未返済融資残高", "未返済融資の株式換算残高"),
  lending: reference("日証金貸株残高", "株", "貸借取引の未返済貸株残高", "未返済の貸株数"),
  fee: metric("逆日歩（品貸料）", "円/株", "株不足時に生じる貸株の追加費用", "品貸入札で決まる1株当たり品貸料", lower(0, .05, .2, .5), 0, "追加費用がない水準を基準とします。", { caution: "発生は需給逼迫の情報であり、無条件の買い材料ではありません。" }),
  short: reference("公表空売り残高", "株", "公表分の空売り残高", "公表対象となる空売り残高株数の集計", "未公表の空売りは含みません。"),
  shortShare: metric("公表空売り残高比率", "%", "発行済株式数に対する公表空売り残高", "公表空売り残高 ÷ 発行済株式数 × 100", lower(.5, 1, 2, 5), 1, "公表された偏りを把握します。"),
  dividendGrowthHistory: metric("5年配当成長率（年率）", "%", "直近5年間の1株配当の年平均成長率", "((当期配当 ÷ 5年前の配当)^(1/5) − 1) × 100", higher(-5, 0, 4, 10), 4, "直近1年の増配と長期の傾向を区別します。"),
  epsGrowth: metric("EPS前年比", "%", "1株利益の成長率", "(当期EPS ÷ 前期EPS − 1) × 100", higher(-10, 0, 5, 12), 5, "株式数の変化も含めた1株利益の伸びを見ます。", { caution: "前期のEPSがゼロ以下の場合は算出しません。" }),
  operatingCashMargin: metric("営業キャッシュフロー率", "%", "売上高に対する営業活動での現金創出率", "営業CF ÷ 売上高 × 100", higher(0, 4, 8, 15), 8, "自己資本比率とあわせて資金創出力を確認します。", noFinancial),
  netCash: metric("ネットキャッシュ／自己資本", "%", "自己資本に対する純現金の大きさ", "−ネットD/E × 100", higher(-120, -60, 0, 20), 0, "有利子負債を差し引いた資金余力を確認します。", noFinancial),
  valuationRelative: metric("過去PER比", "倍", "自身の過去PER水準に対する現在の倍率", "現在の正のPER ÷ 過去年度の正のPERの中央値", lower(.75, .95, 1.1, 1.35), .95, "業種差に加えて銘柄固有の過去水準と比較します。", { excluded: ["reit"], caution: "過去年度の異なる利益の質や構造変化に注意します。" }),
  trendSpread: metric("25日線と75日線の乖離率", "%", "中短期線が中期線を上回る幅", "(25日SMA ÷ 75日SMA − 1) × 100", higher(-3, 0, 2, 5), 2, "短期的に下落していても、中期の上昇構造が残っているかを見ます。"),
  supportGap: metric("支持線からの上方乖離率", "%", "過去の安値による支持水準からの余裕", "(終値 ÷ サポートライン − 1) × 100", target(3, 1, 3, 6, 12), 3, "支持線付近の調整を見ます。", { caution: "支持線は過去の安値であり、今後の下落を止める保証はありません。" }),
  oversoldRsi: metric("RSIの売られすぎ圧力", "", "RSIが低いほど強い売り圧力を示す指標", "14日RSIを売られすぎ強度として判定", lower(25, 35, 42, 50), 35, "RSI35以下を売り圧力の目安とします。", { caution: "星は売り圧力の強さを示します。反転や買い時は示しません。" }),
  oversoldDeviation: metric("25日線下方乖離", "%", "終値の平均線下方への乖離", "(終値 ÷ 25日SMA − 1) × 100", lower(-12, -6, -3, 0), -6, "平均線からの大きな下落を識別します。", { caution: "星は下方乖離の大きさを示します。" }),
  bandGap: metric("ボリンジャーバンド下限乖離", "%", "終値とボリンジャーバンド下限の距離", "(終値 ÷ 20日・2σ下限 − 1) × 100", lower(-4, 0, 2, 5), 0, "下限割れを確認します。", { caution: "下限割れが継続する相場があります。" }),
  ratingChange: metric("総合評価の改善幅", "pt", "同じ評価設定で集計した過去と現在の総合評価の差", "1週前・1か月前それぞれとの差のうち、取得できる最大の差", higher(0, 2, 5, 10), 5, "設定変更による見かけ上の変化を除き、正の改善幅を比較します。", { caution: "同時点の財務・株価を含む保存済み評価データが必要です。" }),
  creditRating: metric("信用需給評価", "段階", "信用需給6カテゴリーの加重評価", "各カテゴリーの得点に設定配点を適用し、5段階に換算", higher(2, 3, 4, 5), 4, "信用需給が比較的良い候補を選ぶ目安です。"),
} satisfies Record<string, MetricDefinition>;

export type MetricId = keyof typeof metrics;
export const definition = (id: MetricId): MetricDefinition => metrics[id];

export function classifySector(sector: string): Sector {
  if (/銀行|bank/i.test(sector)) return "bank";
  if (/保険|insurance/i.test(sector)) return "insurance";
  if (/REIT|投資法人|不動産投資信託/i.test(sector)) return "reit";
  return "general";
}

export const labels = ["未評価：データ不足・対象外", "悪い", "やや悪い", "標準", "良好", "非常に良好"];
export const provisional = "評価はFinLens独自の暫定基準です。モックデータを使用しています。";

export const categories = {
  value: { name: "割安性", ids: ["per", "pbr", "evEbitda"], weight: 20, group: "long" },
  income: { name: "配当魅力度", ids: ["yield", "dividendGrowth"], weight: 15, group: "long" },
  sustainability: { name: "配当持続性", ids: ["payout", "cut", "streak"], weight: 15, group: "long" },
  health: { name: "財務健全性", ids: ["equity", "current", "debt"], weight: 15, group: "long" },
  profitability: { name: "収益性", ids: ["roe", "roa", "roic", "fcfMargin"], weight: 15, group: "long" },
  growth: { name: "成長性", ids: ["growth", "profitGrowth"], weight: 10, group: "long" },
  returns: { name: "株主還元", ids: ["buybackYield"], weight: 10, group: "long" },
  trend: { name: "トレンド", ids: ["adx"], weight: 20, group: "short" },
  liquidity: { name: "流動性", ids: ["avgVolume", "turnover"], weight: 15, group: "short" },
  volume: { name: "出来高動向", ids: ["volumeRatio"], weight: 15, group: "short" },
  pullback: { name: "押し目適性", ids: ["drawdown", "deviation", "rsi"], weight: 15, group: "short" },
  momentum: { name: "モメンタム", ids: ["relative"], weight: 10, group: "short" },
  volatility: { name: "ボラティリティ", ids: ["atrPct"], weight: 10, group: "short" },
  reward: { name: "リスクリワード", ids: ["rr"], weight: 10, group: "short" },
  event: { name: "イベントリスク", ids: ["event"], weight: 5, group: "short" },
  positioning: { name: "信用倍率", ids: ["creditRatio"], weight: 25, group: "credit" },
  buyChange: { name: "信用買い残の増減", ids: ["creditBuyChange"], weight: 20, group: "credit" },
  digestion: { name: "買い残消化日数", ids: ["creditDays"], weight: 20, group: "credit" },
  creditTrend: { name: "信用倍率の推移", ids: ["creditTrend4", "creditTrend13"], weight: 15, group: "credit" },
  outstanding: { name: "発行済株式数に対する信用残", ids: ["creditShare"], weight: 10, group: "credit" },
  lending: { name: "貸借・空売り・逆日歩", ids: ["loanRatio", "fee", "shortShare"], weight: 10, group: "credit" },
} satisfies Record<string, { name: string; ids: MetricId[]; weight: number; group: "long" | "short" | "credit" }>;

export type CategoryId = keyof typeof categories;
export const categoryIds = Object.keys(categories) as CategoryId[];
export const metricIds = Object.keys(metrics) as MetricId[];
