# シオカゼ大逃走

海辺の街で、車を盗んで、ドリフトして、逃げきれ。ブラウザで遊べる3Dアクションゲームです。

遊ぶ: https://pushups-forever.github.io/shiokaze/

## フォルダ

- `src/` ゲーム本体。直すのはここ
- `tools/` 公開版を作る道具（アイコン、オフライン対応、ホーム画面への追加）
- `docs/` 公開版。`tools/build.py` が作るので、直接は直さない

## 直したら

```
npm install
npm run build
```

`docs/` ごと `main` に push すると、GitHub Pages に出ます。

3D表示に [three.js](https://threejs.org/)（MIT License）を使っています。
