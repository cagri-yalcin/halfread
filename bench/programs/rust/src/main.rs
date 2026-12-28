use std::io::BufRead;
fn main() {
    for l in std::io::stdin().lock().lines() {
        let l = l.unwrap(); let f: Vec<&str> = l.split(' ').collect();
        let a = hex::decode(&f[0][1..]).unwrap(); let b = hex::decode(&f[1][1..]).unwrap();
        let check = |h: &str| match bcrypt::verify(&b, h) { Ok(true) => "yes", Ok(false) => "no", Err(_) => "refuse" };
        let own = match bcrypt::hash(&a, 4) { Ok(h) => check(&h), Err(_) => "unmade" };
        println!("{} {}", own, check(&format!("$2b{}", f[2])));
    }
}
