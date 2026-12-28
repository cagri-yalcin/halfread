<?php
while (($l = fgets(STDIN)) !== false) { [$a, $b, $old] = explode(' ', trim($l)); $a = hex2bin(substr($a, 1)); $b = hex2bin(substr($b, 1));
  $check = function ($h) use ($b) { try { return password_verify($b, $h) ? 'yes' : 'no'; } catch (\Throwable $e) { return 'refuse'; } };
  try { $h = password_hash($a, PASSWORD_BCRYPT, ['cost' => 4]); } catch (\Throwable $e) { $h = null; }
  echo ($h ? $check($h) : 'unmade'), ' ', $check('$2y' . $old), "\n"; }
