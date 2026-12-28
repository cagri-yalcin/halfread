"""One line in: stored, tried and an old hash. One line out: does a login work against a new hash, and against the old one?"""

import sys

import bcrypt

if sys.argv[1:] == ["hash"]:
    for line in sys.stdin:
        print(bcrypt.hashpw(bytes.fromhex(line[1:].strip()), bcrypt.gensalt(4)).decode()[3:])
    raise SystemExit


def check(password: bytes, stored: bytes) -> str:
    try:
        return "yes" if bcrypt.checkpw(password, stored) else "no"
    except ValueError:
        return "refuse"


for line in sys.stdin:
    first, second, old = line.split()
    tried = bytes.fromhex(second[1:])
    try:
        own = check(tried, bcrypt.hashpw(bytes.fromhex(first[1:]), bcrypt.gensalt(4)))
    except ValueError:
        own = "unmade"
    print(own, check(tried, b"$2b" + old.encode()))
