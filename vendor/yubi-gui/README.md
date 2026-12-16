# YUBI GUI

ルービックキューブの手順を入力すると、手・指・ホールドの指遣いを探索し、3D の手のアニメーションとチャートで見せる Web アプリです。

- 公開版: https://yubi-gui.vercel.app
- CubeRoot 版では、藤原正人（ms3bf）による原版の画面と再生処理を TypeScript に移植しています。[統合手順](../YUBI-GUI.md)も参照してください。

## 指遣いの選好

歯車から「指遣いの選好」を開き、CFOP または BLD にチェックを入れます。初期値は CFOP です。CFOP はスピードソルブの動画から追加学習したモデル、BLD は従来のモデルを使います。選択はブラウザに保存されます。

通常の探索結果は切り替えるとすぐに更新されます。編集中の手順、保存・共有した指遣い、Recon の結果を開いているときは、次の探索から適用します。

## まっさんの指遣い

「ケース一覧」か歯車の「まっさんの指遣いを表示」をオンにして、一覧からケースを選びます。本人の記録にある左右の開始ホールド、各手の指遣い、途中の持ち替えをそのまま使い、再生時刻は現在のエンジンで計算します。通常の「探索」ボタンや自由入力には CFOP / BLD の設定を使います。

957ケースに記録があります。「2通り」の6ケースは候補欄で両方を選べます。初めに新しい方を表示します。PLL H と Nb は本人が記録した別手順です。PLL Y は未登録のため、このモードでは選択できません。

## しくみ

探索エンジン（候補生成・スケジューラ・評価モデル）は Rust で書いて WebAssembly にしたもので、ビルド済みのものが `engine/releases/<hash>/`、ソースが `engine-src/` にあります。すべてブラウザ内で計算し、サーバーへ推論を送りません。3D は three.js、手と動作は `product/` と `assets/` のデータを使います。

エンジンだけを自分のアプリに組み込む方法（入出力の仕様、Node やブラウザからの呼び方、ソースからのビルド）は [ENGINE_API.md](ENGINE_API.md) にまとめています。

## 手元で動かす

CubeRoot のルートで、指定の Node.js とクライアントの依存関係を準備してから実行します。単体版の出力先を静的ファイルサーバのルートにします。

```sh
node vendor/sync-yubi.mts --standalone
cd .tmp/scratch/yubi-gui-standalone
python3 -m http.server 8000 --bind 127.0.0.1
# → http://localhost:8000/
```

`file://` で直接開くと Worker と WASM が読み込めないため動きません。Vercel では `vercel.json` のヘッダ設定（`*.bin.gz` の `Content-Encoding: gzip`、クリップと WASM の長期キャッシュ）がそのまま使われます。

## 手の描画と動作

手の形状は掌、指、前腕の断面から作った一体の表面に、指先ごとの爪を加えたものです。関節の基準姿勢、変形用の重み、UVも新たに作成しました。肌はこのモデル用に生成した手の甲と掌の画像を投影しています。

- 左右で1つの形状と肌の画像を共有します。片手の描画には爪込みで8,688頂点、14,520三角形を使います。各頂点には最大4関節の重みがあり、GPUで双対クォータニオンを使って変形します。肌の画像は1,088×1,088画素で、掌・指先・爪に多くの画素を割り当てています。肌の色から細かな凹凸を推定し、指が重なったときの陰影と爪の光沢を同じ描画処理で表現します。
- `assets/natural_motion.bin.gz` は292配置と連続デモの手首・関節の曲線です。左右共通の曲線をまとめ、前の2点から予測した値との差を保存します。再生時に使う動作だけを展開します。探索で決まった手順と回転順を保ち、隣の動作へ補間します。指腹とキューブの接触は近似です。
- `assets/hand_model.bin.gz` は頂点座標・UV・インデックスを差分で保存し、`product/dist/skeleton.json` のSHA-256を保持しています。骨格を変更する場合は両ファイルを合わせて更新してください。UVを変更する場合はモデルと `assets/hand_skin.webp` を一緒に更新し、読み込みURLの版も進めてください。

CubeRoot のルートで `node --test vendor/yubi-gui/test/hand.test.ts` を実行すると、データの整合性、圧縮サイズ、表面の閉じ方、爪と肌の区別、左右のM2などを確認できます。

## 以前の版を使う

各タグから別フォルダに復元できます。

- [before-hand-detail-20261213](https://github.com/ms3bf/yubi-gui/tree/before-hand-detail-20261213) は肌・爪と関節の変形を調整する直前の版です。
- [before-skin-refinement-20261213](https://github.com/ms3bf/yubi-gui/tree/before-skin-refinement-20261213) は手の軽量化を進める前の版です。
- [pre-natural-hand-20261213](https://github.com/ms3bf/yubi-gui/tree/pre-natural-hand-20261213) は新しい手を導入する前の版です。

```sh
git clone --branch before-hand-detail-20261213 https://github.com/ms3bf/yubi-gui.git yubi-gui-previous
cd yubi-gui-previous
python -m http.server 8000
```

## ライセンス

[MIT License](LICENSE)。同梱の three.js の著作権表示とライセンスは [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) にあります。
