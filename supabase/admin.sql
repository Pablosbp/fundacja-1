-- Po rejestracji swojego konta: wpisz swój e-mail i uruchom, aby zostać administratorem.
update public.profiles set role = 'admin', approved = true
where email = 'TWOJ-EMAIL@example.com';
