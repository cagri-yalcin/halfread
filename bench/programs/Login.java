import java.io.*; import java.util.*; import org.mindrot.jbcrypt.BCrypt;
public class Login { static String t(String h) throws Exception { return new String(HexFormat.of().parseHex(h.substring(1)), "UTF-8"); }
  static String check(String b, String h) { try { return BCrypt.checkpw(b, h) ? "yes" : "no"; } catch (Exception e) { return "refuse"; } }
  public static void main(String[] z) throws Exception { BufferedReader r = new BufferedReader(new InputStreamReader(System.in)); String l;
    while ((l = r.readLine()) != null) { String[] f = l.split(" "); String b = t(f[1]), h; try { h = BCrypt.hashpw(t(f[0]), BCrypt.gensalt(4)); } catch (Exception e) { h = null; }
      System.out.println((h == null ? "unmade" : check(b, h)) + " " + check(b, "$2a" + f[2])); } } }
