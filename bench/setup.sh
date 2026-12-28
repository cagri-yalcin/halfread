#!/bin/bash
# Installs the real libraries into build/ (Ubuntu). "newest" takes Ruby and Go from their own registries, not from Ubuntu.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build
[ "${SKIP_APT:-}" ] || { sudo apt-get update -q && sudo apt-get install -y -q php-cli ruby ruby-bcrypt golang-go golang-golang-x-crypto-dev default-jdk-headless libjbcrypt-java apache2-utils python3-venv postgresql postgresql-contrib; }
python3 -m venv build/py4 && build/py4/bin/pip install -q 'bcrypt==4.3.0'
python3 -m venv build/py5 && build/py5/bin/pip install -q 'bcrypt>=5'
npm install --silent --no-save --prefix build/node bcrypt bcryptjs
cargo build --release -q --manifest-path bench/programs/rust/Cargo.toml --target-dir build/rust
mkdir -p build/java build/go
javac -d build/java -cp /usr/share/java/jbcrypt.jar bench/programs/Login.java
if [ "${1:-}" = newest ]; then
  sudo /usr/bin/gem install --no-document bcrypt
  cp bench/programs/main.go build/go/
  (cd build/go && go mod init login && go get golang.org/x/crypto/bcrypt@latest && go build -o ../login-go .)
else
  GO111MODULE=off GOPATH=/usr/share/gocode go build -o build/login-go bench/programs/main.go
fi
