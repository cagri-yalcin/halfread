#!/bin/bash
# Makes a password file with htpasswd and asks htpasswd if the second password fits.
f=$(mktemp)
ask() {
  if said=$(htpasswd -vb "$f" u "$1" 2>&1); then printf yes; elif [[ $said == *"too long"* ]]; then printf refuse; else printf no; fi
}
while read -r a b old; do
  printf -v a '%b' "$(sed 's/../\\x&/g' <<<"${a:1}")"
  printf -v b '%b' "$(sed 's/../\\x&/g' <<<"${b:1}")"
  if htpasswd -cbB -C 4 "$f" u "$a" 2>/dev/null; then ask "$b"; else printf unmade; fi
  printf ' '
  printf 'u:$2y%s\n' "$old" >"$f"
  ask "$b"; echo
done
rm -f "$f"
