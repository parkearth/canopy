// Artistic motion profiles, not telemetry. Keys follow tools/traits.txt.
// light preference, tempo, setting, action cue
const rows = `中白鷺 D 86 bank 岸邊緩步探喙
埃及聖䴉 D 95 bank 低頭探泥
夜鷺 N 78 bank 入夜沿岸守候
大白鷺 D 71 bank 伸頸伺魚
小白鷺 D 111 bank 淺灘快步
牛背鷺 D 105 field 草地覓蟲
白琵鷺 M 84 bank 左右掃喙
蒼鷺 M 67 bank 水際靜候
黑冠麻鷺 M 77 shade 林下停步覓食
黑面琵鷺 M 89 bank 橫掃淺水
高蹺鴴 M 116 bank 長腿涉行
青足鷸 M 120 bank 沿岸探食
鸕鷀 D 94 water 游弋俯身
小水鴨 M 117 water 水面低頭覓食
尖尾鴨 M 100 water 浮游伸頸
琵嘴鴨 M 94 water 擺喙濾食
白胸苦惡鳥 T 111 bank 岸邊穿行
白骨頂 M 109 water 點頭划水
紅冠水雞 M 114 bank 水草邊探步
綠頭鴨 M 100 water 浮游理羽
花嘴鴨 M 96 water 水面漂游
赤頸鴨 M 104 water 水面啄食
松雀鷹 D 122 air 林間短距滑翔
蛇鵰 D 74 air 高空盤旋
遊隼 D 137 air 快速滑行
魚鷹 D 86 air 水域上方巡飛
鳳頭蒼鷹 D 101 air 林緣巡飛
黑翅鳶 D 108 air 振翅觀察
黑鳶 D 78 air 乘風盤旋
黃嘴角鴞 N 72 crown 樹冠轉頭警戒
領角鴞 N 84 crown 枝頭夜間張望
五色鳥 D 105 crown 樹梢停棲
八哥 D 110 field 落地啄食
南亞夜鷹 N 120 field 暮色低飛
台灣竹雞 D 98 shade 林下小步
喜鵲 D 96 crown 樹間滑翔
大卷尾 D 130 crown 離枝追飛
大彎嘴 D 101 shade 林下翻找
家八哥 D 114 field 地表搜尋
岩鴿 D 103 field 點頭啄食
棕背伯勞 D 119 crown 高處守望
灰樹鵲 D 99 crown 林間換枝
烏領椋鳥 D 106 field 地面覓食
珠頸斑鳩 D 92 field 緩步啄食
田鷸 T 90 bank 泥地探喙
白尾八哥 D 113 field 草地啄食
白眉鶇 D 107 shade 林下跳步
白腰草鷸 M 111 bank 水際覓食
白腹鶇 D 103 shade 林緣探食
紅嘴黑鵯 D 117 crown 樹梢張望
紅鳩 D 108 field 落地覓籽
綠鳩 D 87 crown 樹冠停留
臺灣紫嘯鶇 D 93 bank 溪畔換位
臺灣藍鵲 D 89 crown 展尾換枝
輝椋鳥 D 112 crown 樹梢短飛
金背鳩 D 93 field 啄食與張望
紅耳泥龜 D 102 bank 池畔伸頸
斑龜 D 95 bank 岸邊曬背
黃腹彩龜 D 104 bank 水邊探頭
古巴彩龜 D 98 bank 緩步曬背
鱉 M 119 bank 水際探吻
柴棺龜 M 78 shade 林下緩行
龜殼花 N 80 shade 落葉間緩移
赤尾青竹絲 N 64 shade 林蔭伏守
茶斑蛇 D 112 field 草叢游行
雨傘節 N 89 shade 暗處探路
赤背松柏根 N 76 shade 地表嗅探
白腹遊蛇 M 96 bank 近水游行
泰雅鈍頭蛇 N 66 shade 林下緩移
擬龜殼花 N 83 shade 落葉間穿行
草花蛇 D 123 bank 岸邊巡行
大頭蛇 N 97 shade 夜間探路
飯匙倩 M 110 field 探舌與抬身
白鼻心 N 83 shade 林緣嗅探
穿山甲 N 68 shade 低頭尋蟻
赤腹松鼠 D 135 trunk 樹幹攀爬
鼬獾 N 87 shade 貼地嗅聞
食蟹獴 D 108 bank 水邊搜尋
山羌 T 90 shade 林間停步警戒
臺灣野豬 M 81 shade 低頭拱地
麝香貓 N 95 shade 林緣潛行`;
export const profiles = Object.fromEntries(
  rows.split("\n").map((row) => {
    const [name, light, tempo, habitat, cue] = row.split(" ");
    return [
      name,
      {
        light,
        tempo: +tempo / 100,
        habitat,
        cue,
        period: {
          D: "偏日間",
          N: "偏夜間",
          T: "晨昏較活躍",
          M: "日夜皆可活動",
        }[light],
      },
    ];
  }),
);
export function activity(profile, y) {
  const day = Math.max(0, Math.min(1, (y + 0.12) / 0.28)),
    dusk = Math.exp(-((y / 0.19) ** 2));
  return {
    D: 0.04 + 0.93 * day,
    N: 0.04 + 0.94 * (1 - day),
    T: 0.39 + 0.61 * dusk,
    M: 0.65 + 0.22 * dusk + 0.1 * day,
  }[profile.light];
}
export function indicator(name, y) {
  const profile = profiles[name],
    a = activity(profile, y);
  return (
    profile.period +
    " · " +
    (a < 0.22 ? "休息為主" : a < 0.58 ? "間歇活動" : profile.cue)
  );
}
