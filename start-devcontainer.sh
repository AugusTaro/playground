#!/bin/bash

# my-play-groundのdevcontainerを起動するスクリプト

CONTAINER_NAME="my-play-ground-dev"
WORKSPACE_DIR="/Users/tmizushima/src/private/my-play-ground"

# 既存のコンテナを確認
if docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    echo "既存のコンテナを起動しています..."
    docker start ${CONTAINER_NAME}
else
    echo "新しいコンテナを作成しています..."

    # Dockerfileからイメージをビルド
    docker build -t my-play-ground-image \
        --build-arg TZ="${TZ:-America/Los_Angeles}" \
        "${WORKSPACE_DIR}/.devcontainer"

    # コンテナを起動
    docker run -d \
        --name ${CONTAINER_NAME} \
        --cap-add=NET_ADMIN \
        --cap-add=NET_RAW \
        -v "${WORKSPACE_DIR}:/workspace" \
        -v claude-code-bashhistory-my-play-ground:/commandhistory \
        -v claude-code-config-my-play-ground:/home/node/.claude \
        -e NODE_OPTIONS="--max-old-space-size=4096" \
        -e CLAUDE_CONFIG_DIR="/home/node/.claude" \
        -e POWERLEVEL9K_DISABLE_GITSTATUS="true" \
        -w /workspace \
        my-play-ground-image \
        sleep infinity

    # 初期化スクリプトを実行
    docker exec -u root ${CONTAINER_NAME} /usr/local/bin/init-firewall.sh
    docker exec -u node ${CONTAINER_NAME} /usr/local/bin/init-dev-env.sh
fi

echo "コンテナ '${CONTAINER_NAME}' が起動しました"
echo "VSCodeのターミナルプロファイルから接続できます"
