#!/bin/sh
# Temporary official-source build until ruby:4.1.0-slim is published.
set -eu
apt-get update -qq
apt-get install --no-install-recommends -y ca-certificates curl build-essential autoconf ruby libffi-dev libgdbm-dev libgdbm-compat-dev libgmp-dev libncurses-dev libssl-dev libyaml-dev zlib1g-dev libzstd-dev
mkdir -p /usr/src/ruby
curl --fail --location --retry 3 'https://cache.ruby-lang.org/pub/ruby/4.1/ruby-4.1.0.tar.gz?source=4.1.0' -o /tmp/ruby.tar.gz
echo '26d71377347b7d8c608b562684ebdcd052737586da1b0891c4766ec65a6be2d3  /tmp/ruby.tar.gz' | sha256sum --check --strict
tar -xzf /tmp/ruby.tar.gz -C /usr/src/ruby --strip-components=1
cd /usr/src/ruby
LDFLAGS='-Wl,-z,relro -Wl,-z,now' ./configure --disable-install-doc --enable-shared --enable-yjit --enable-zjit
make -j4
make install DESTDIR=/ruby-install
