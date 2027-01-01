#!/usr/bin/env bash
# Makes the install the steps of docs/issues/pkp-lib-13211-upgraded-from-ojs2-review-complete-raw-codes.md start from:
# OJS 2.4.8-5 installed from PKP's package, a journal and three users made on its screens (ojs2.js), then PKP's own
# upgrades to OJS 3.2.1-5 (the last version that takes an OJS 2) and to the tip of stable-3_3_0. carry.js goes on from there.
#   old.sh <work folder>
#   LOCALES='fr_CA, ca_ES' old.sh <work folder>     the site installed with these languages beside English
# OJS 2.4.8 runs on PHP 5.6 and OJS 3.2.1 on PHP 7.3: both are unpacked from the distribution's packages into the work folder,
# nothing is installed. The upgrade to 3.3 runs on the machine's PHP 8.2.
# The old versions do not run on today's PostgreSQL as shipped. Four adaptations, marked 1 to 4 below:
#   1. Both versions' database layer (ADOdb) reads the column pg_attrdef.adsrc, which PostgreSQL 12 removed; the copies read
#      pg_get_expr(adbin, adrelid) instead, which is the same text. No other code of theirs is changed.
#   2. The settings tables' column setting_type gets an empty default.
#   3. Renamed tables' primary keys and sequences get the names of their tables.
#   4. Unique indexes become unique constraints.
set -euo pipefail
W=$(realpath -m "$1"); here=$(cd "$(dirname "$0")" && pwd); repo=$(cd "$here/../../../../.." && pwd)
db=ojs_lr0101d_old; port=8095
mkdir -p "$W/dl"; cd "$W"
for v in 2.4.8-5 3.2.1-5; do
  [ -f "dl/ojs-$v.tar.gz" ] || curl -sSfL -o "dl/ojs-$v.tar.gz" "https://pkp.sfu.ca/ojs/download/ojs-$v.tar.gz"
done
php() { # php <5.6|7.3>: a folder with that PHP and a `php` starter
  local v=$1 d=$W/php$1 m x l
  [ -x "$d/php" ] && return
  mkdir -p "$d/debs" "$d/conf"; cd "$d/debs"
  apt-get download php$v-{cli,common,pgsql,mbstring,xml,json,curl} $([ "$v" = 5.6 ] && echo libpcre3) >/dev/null
  for p in *.deb; do dpkg -x "$p" ..; done
  cd ..; x=$(ls -d usr/lib/php/2*); l=$(dirname "$(find . -name 'libpcre.so.3' | head -1)")
  for m in json mbstring pdo pgsql pdo_pgsql xml dom simplexml xmlreader xmlwriter xsl curl iconv ctype tokenizer fileinfo posix gettext; do
    [ -f "$x/$m.so" ] && echo "extension=$m.so"; done > conf/php.ini
  printf '#!/bin/sh\nexport LD_LIBRARY_PATH=%s\nexec %s/usr/bin/php%s -c %s/conf/php.ini -d extension_dir=%s/%s -d memory_limit=1G -d date.timezone=UTC -d error_reporting=22519 "$@"\n' \
    "$d/$l" "$d" "$v" "$d" "$d" "$x" > php; chmod +x php; cd "$W"
}
php 5.6; php 7.3
rm -rf ojs-2.4.8-5 ojs-3.2.1-5 files public; mkdir -p files public
for v in 2.4.8-5 3.2.1-5; do
  tar xzf "dl/ojs-$v.tar.gz"
  # Adaptation 1
  grep -rl "d\.adsrc" --include=*.php "ojs-$v" | xargs sed -i 's/d\.adsrc/pg_get_expr(d.adbin, d.adrelid)/g'
  mkdir -p "ojs-$v"/cache/{t_cache,t_compile,_db}
done
dropdb --if-exists --force "$db"; createdb "$db"

echo "== OJS 2.4.8-5, installed by its own tool"
cd "$W/ojs-2.4.8-5"; cp config.TEMPLATE.inc.php config.inc.php
printf '%s\n' en_US "${LOCALES:-}" '' utf-8 utf8 '' "$W/files" sha1 admin admin admin admin@mailinator.com postgres 127.0.0.1 e2e e2e "$db" n ojs2.localhost n y |
  "$W/php5.6/php" tools/install.php 2>/dev/null | tail -1
sed -i "s#^base_url = .*#base_url = \"http://127.0.0.1:$port\"#; s#^installed = Off#installed = On#" config.inc.php
"$W/php5.6/php" -S "127.0.0.1:$port" > "$W/server-248.log" 2>&1 & srv=$!
trap 'kill $srv 2>/dev/null || true' EXIT
sleep 1; (cd "$repo" && node "$here/ojs2.js" "http://127.0.0.1:$port" "$W/shots-248")
kill $srv; trap - EXIT

echo "== upgrade to OJS 3.2.1-5"
cd "$W/ojs-3.2.1-5"; cp config.TEMPLATE.inc.php config.inc.php
sed -i "s#^base_url = .*#base_url = \"http://127.0.0.1:$port\"#; s#^installed = Off#installed = On#; s#^driver = mysqli#driver = postgres9#; s#^host = localhost#host = 127.0.0.1#
  s#^username = ojs#username = e2e#; s#^password = ojs#password = e2e#; s#^name = ojs#name = $db#; s#^files_dir = .*#files_dir = $W/files#; s#^encryption = .*#encryption = sha1#; s#^connection_charset = .*#connection_charset = utf8#" config.inc.php
# Adaptation 2: 3.2.1's upgrade writes settings without their type, which MySQL's loose mode fills with '' and PostgreSQL refuses.
for t in journal_settings plugin_settings site_settings; do psql -X -q "$db" -c "alter table $t alter column setting_type set default ''"  2>/dev/null || true; done
"$W/php7.3/php" tools/upgrade.php upgrade > "$W/upgrade-321.log" 2>&1 || true
tail -2 "$W/upgrade-321.log"

echo "== upgrade to the tip of stable-3_3_0 (PHP 8.2)"
code=$repo/checkouts/stable-3_3_0/ojs
# Adaptation 3: tables 3.0 renamed kept the old names of their primary key and sequence on PostgreSQL (article_files_pkey); 3.3 drops them by the table's name.
psql -X -q -At "$db" -c "select format('alter table %s rename constraint %I to %I;', conrelid::regclass, conname, conrelid::regclass || '_pkey') from pg_constraint where contype = 'p' and conname <> conrelid::regclass || '_pkey' and connamespace = 'public'::regnamespace" > "$W/pkeys.sql"
psql -X -q -At "$db" -c "select format('alter sequence %s rename to %I;', s.oid::regclass, t.relname || '_' || a.attname || '_seq') from pg_class s join pg_depend d on d.objid = s.oid and d.deptype = 'a' join pg_class t on t.oid = d.refobjid join pg_attribute a on a.attrelid = t.oid and a.attnum = d.refobjsubid where s.relkind = 'S' and s.relname <> t.relname || '_' || a.attname || '_seq'" >> "$W/pkeys.sql"
psql -X -q "$db" -f "$W/pkeys.sql"
sed "s#^public_files_dir = .*#public_files_dir = public#" "$W/ojs-3.2.1-5/config.inc.php" > "$W/config-33.inc.php"
(cd "$code" && PKP_CONFIG_FILE="$W/config-33.inc.php" php8.2 -d memory_limit=1G -d error_reporting=22519 tools/upgrade.php upgrade) > "$W/upgrade-33.log" 2>&1 || true
tail -2 "$W/upgrade-33.log"
rm -f "$code"/cache/fc-pluginSettings-*.php # 3.3 keeps them in the checkout, whichever install it served
# Adaptation 4: 3.4 and later drop unique keys as constraints; the older installers made them as plain unique indexes on PostgreSQL.
psql -X -q -At "$db" -c "select format('alter table %s add constraint %I unique using index %I;', i.indrelid::regclass, c.relname, c.relname) from pg_index i join pg_class c on c.oid = i.indexrelid where i.indisunique and not i.indisprimary and i.indexprs is null and i.indpred is null and c.relnamespace = 'public'::regnamespace and not exists (select 1 from pg_constraint k where k.conindid = i.indexrelid)" > "$W/uniques.sql"
psql -X -q "$db" -f "$W/uniques.sql"
psql -X "$db" -c "select major, minor, revision, build, current from versions where product_type = 'core' order by date_installed, major, minor"
