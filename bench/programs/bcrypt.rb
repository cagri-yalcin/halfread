require 'bcrypt'
STDIN.each_line do |l|
  a, b, old = l.split; a = [a[1..]].pack('H*'); b = [b[1..]].pack('H*')
  check = ->(h) { begin; BCrypt::Password.new(h) == b ? 'yes' : 'no'; rescue StandardError; 'refuse'; end }
  h = begin; BCrypt::Password.create(a, cost: 4).to_s; rescue StandardError; nil; end
  puts "#{h ? check.(h) : 'unmade'} #{check.('$2a' + old)}"
end
