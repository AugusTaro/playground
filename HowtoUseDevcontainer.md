# my-play-ground

Claude Code実験用のdevcontainer環境

## 使い方

### コンテナを起動

```bash
./start-devcontainer.sh
```

### コンテナに入る

```bash
docker exec -it -u node -w /workspace my-play-ground-dev /bin/zsh
```

### コンテナから出る

```bash
exit
```

または `Ctrl+D`

## 環境

- Node.js 20
- Claude Code 2.0.36
- zsh
- git, gh (GitHub CLI)

## コンテナの停止・削除

```bash
# 停止
docker stop my-play-ground-dev

# 削除（再ビルドしたい時）
docker stop my-play-ground-dev
docker rm my-play-ground-dev
docker rmi my-play-ground-image
```
