# HalfRead

[![tests](https://github.com/cagri-yalcin/halfread/actions/workflows/tests.yml/badge.svg)](https://github.com/cagri-yalcin/halfread/actions/workflows/tests.yml)

**bcrypt stopped reading before your password began.**

bcrypt reads 72 bytes and no more. If your code puts a user id, a name or a secret in front of the password, the password can fall off the end. Then a wrong one opens the account too. HalfRead shows how much of the password is left, and what eleven libraries do with the rest.

**[Try it in your browser](https://cagri-yalcin.github.io/halfread/)**. Nothing you type is sent anywhere.

![72 bytes are used up by the user id and the address; the password behind them is only an outline](docs/demo.png)

## On the command line

You need Node.js 20 or newer. There is nothing else to install. Use a made up password: what you type stays in the history of your shell.

```console
$ npx github:cagri-yalcin/halfread "40213778:maximilian.featherstonehaugh-wright@accounts.northwind.example:" "correct horse"
85 bytes go into bcrypt, 72 of them stand before the password. It reads 72 at most.

                       new password          login against a hash
  PHP password_hash    saved                 ANY PASSWORD IS RIGHT
  Node.js bcrypt       saved                 ANY PASSWORD IS RIGHT
  Python bcrypt 5      refused (too long)    refuses it
  Go x/crypto          refused (too long)    ANY PASSWORD IS RIGHT
  …
```

`--first hex`, `base64` or `raw` is for code that makes a SHA-256 digest first. The exit code is 1 if not all of the password counts everywhere.

## Is it dangerous?

| What goes into bcrypt | What happens |
|---|---|
| the password alone, up to 72 bytes | All of it counts. |
| the password alone, longer | The end does not count. Not nice, but somebody would have to know the first 72 bytes. |
| user id + name + password | **With a long name fewer letters of the password count, or none.** The part in front is no secret. |
| a digest as hex or base64 | All of it counts. |
| a digest as raw bytes | About 12 in 100 have a zero byte. PHP and Ruby do not save those, and a login in PHP looks only at what stands before the zero. |

The third line is not made up. In 2024 Okta had to repair a login cache that was built this way: [their advisory](https://trust.okta.com/security-advisories/okta-ad-ldap-delegated-authentication-username/).

## What the libraries do

| | More than 72 bytes, new password | More than 72 bytes, login | Zero byte, new password | Zero byte, login |
|---|---|---|---|---|
| PHP `password_hash` | cut | cut | refused | **stops there** |
| Node.js `bcrypt`, `bcryptjs` | cut | cut | read | read |
| Python `bcrypt` 5 | refused | refused | read | read |
| Python `bcrypt` 4 | cut | cut | read | read |
| Go `x/crypto` | refused | **cut** | read | read |
| Ruby `bcrypt` | cut | cut | refused | refused |
| Java jBCrypt | cut | cut | read | read |
| Rust `bcrypt` (`hash`) | cut | cut | read | read |
| PostgreSQL `crypt()` | cut | cut | not possible | not possible |
| Apache `htpasswd` | cut, refused from 256 on | cut, refused from 256 on | not possible | not possible |

Go is the one to look at twice. It refuses to make a new hash from a long password, but it still compares a long one with an old hash, and cuts it for that.

One more oddity: bcrypt repeats a short password with a zero byte in between until it has 72 bytes. So where a zero byte is read, `ab` and `ab`, zero, `ab` are the same password.

## What to do

- Give bcrypt the password and nothing else. It makes its own salt.
- Refuse more than 72 **bytes**. An emoji has four or more, a Turkish `ş` has two.
- If you need longer passwords or a pepper, make an HMAC-SHA-256 with a secret key first and hand it over as base64.
- For something new, take Argon2id.

## How it is checked

`bench/engine.mjs` makes random pairs of passwords: letters of one to four bytes, raw bytes, zero bytes, many with a length near 72. Each program makes a hash from the first and is asked if the second one fits, once with its own hash and once with an old one. The tool has to give the same answer.

In the largest run that was 600,000 answers of ten programs, with no difference. The eleventh, `htpasswd`, is slower. There the first run found something that the tool did not know: it refuses passwords from 256 bytes on. With that added, 24,000 answers had no difference.

Every push does it again with new ones: once with the versions of Ubuntu 24.04, once with the newest Ruby and Go libraries.

## Limits

- It knows bcrypt only.
- Spring Security, .NET, and frameworks such as Laravel or Django are not measured. Some of them check the length themselves or make a digest first.
- Versions differ. Measured were PHP 8.3, Node.js `bcrypt` 6.0 and `bcryptjs` 3.0, Python `bcrypt` 4.3 and 5.1, Go `x/crypto` 0.19 and the newest, Ruby `bcrypt` 3.1.18 and the newest, jBCrypt 0.4, Rust `bcrypt` 0.19, PostgreSQL 16 and Apache 2.4.
- `bcryptjs` and jBCrypt take text, so they were not given raw bytes.

## Before this

The limit is as old as bcrypt, and OWASP's [Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) names it. What was hard to find is what each library does with it.

The fonts are Gabarito and Sometype Mono (OFL).

## Türkçe özet

bcrypt en fazla 72 bayt okur. Kodunuz parolanın önüne kullanıcı numarası, ad ya da gizli bir metin ekliyorsa parola bu sınırın dışında kalabilir; o zaman yanlış parola da hesabı açar. HalfRead parolanın ne kadarının okunduğunu ve on bir kütüphanenin geri kalanla ne yaptığını gösterir. Go kitaplığı uzun parolayı kaydetmez, ama eski bir özetle karşılaştırırken yine keser. Korunmak için bcrypt'e yalnızca parola verilmeli, 72 bayttan uzunu reddedilmeli (karakter değil bayt sayılmalı), yeni sistemlerde Argon2id seçilmelidir.

## Licence

MIT. Developed with Claude (AI) by İbrahim Çağrı Yalçın.
