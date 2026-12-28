package main

import (
	"bufio"
	"encoding/hex"
	"fmt"
	"os"
	"strings"

	"golang.org/x/crypto/bcrypt"
)

func main() {
	in := bufio.NewScanner(os.Stdin)
	for in.Scan() {
		f := strings.Split(in.Text(), " ")
		a, _ := hex.DecodeString(f[0][1:])
		b, _ := hex.DecodeString(f[1][1:])
		check := func(h []byte) string {
			e := bcrypt.CompareHashAndPassword(h, b)
			if e == nil {
				return "yes"
			}
			if e == bcrypt.ErrMismatchedHashAndPassword {
				return "no"
			}
			return "refuse"
		}
		own := "unmade"
		if h, e := bcrypt.GenerateFromPassword(a, 4); e == nil {
			own = check(h)
		}
		fmt.Println(own, check([]byte("$2b"+f[2])))
	}
}
