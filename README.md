# 高校入試の復習ノート

中学生の高校入試対策用サイトです。公開ページ: https://asurain2023.github.io/koukou/

- `shakai/` 社会、`rika/` 理科。それぞれの `questions.csv` が問題データです。
- `app.js` と `style.css` は全教科で共通です。

## questions.csv の列

| 列 | 内容 |
|---|---|
| id | 問題の番号。重複させず、公開後は変えない（学習記録がこの番号に結びつくため） |
| field / unit | 分野 / 単元 |
| weight | 重点度。3がいちばん出やすく、1が出にくい |
| question / answer | 問題文 / 正解 |
| wrong1〜wrong3 | 不正解の選択肢 |
| explanation / tip | 解説 / 覚え方（空でもよい） |
| tag | `計算` は計算の特訓に出る。`静` は正解・不正解のときのボケを出さない |
| fig | 雨温図。`12か月の気温;12か月の降水量` |

並べ替え問題は、`answer` を `A→B→C→D` の形で書き、wrong1〜wrong3 を空にします。
