from getpass import getpass
from pathlib import Path
from secrets import token_urlsafe

import pymysql
from dotenv import set_key

env_file = Path(__file__).resolve().parents[1] / ".env"

admin_user = input("Usuario administrador [root]: ").strip() or "root"
admin_password = getpass("Senha do administrador (Enter se vazia): ")

new_password = token_urlsafe(36)
stage = "Conexao administrativa"

try:
    with pymysql.connect(
        host="127.0.0.1",
        port=3306,
        user=admin_user,
        password=admin_password,
        charset="utf8mb4",
        autocommit=True,
        connect_timeout=10
    ) as connection:
        with connection.cursor() as cursor:
            cursor.execute("SELECT VERSION()")
            print("Versao do servidor:", cursor.fetchone()[0])

            stage = "Verificacao do banco"

            cursor.execute("""
                CREATE DATABASE IF NOT EXISTS florenza
                CHARACTER SET utf8mb4
                COLLATE utf8mb4_unicode_ci
            """)

            for host in ("localhost", "127.0.0.1"):
                stage = f"Configuracao da conta florenza_app@{host}"

                cursor.execute(
                    "SELECT COUNT(*) FROM mysql.user "
                    "WHERE User = %s AND Host = %s",
                    ("florenza_app", host)
                )

                exists = cursor.fetchone()[0] > 0

                if exists:
                    try:
                        cursor.execute(
                            f"ALTER USER 'florenza_app'@'{host}' IDENTIFIED BY %s",
                            (new_password,)
                        )
                    except pymysql.MySQLError as error:
                        if error.args[0] != 1064:
                            raise

                        cursor.execute(
                            f"SET PASSWORD FOR 'florenza_app'@'{host}' = PASSWORD(%s)",
                            (new_password,)
                        )
                else:
                    cursor.execute(
                        f"CREATE USER 'florenza_app'@'{host}' IDENTIFIED BY %s",
                        (new_password,)
                    )

                stage = f"Permissoes da conta {host}"

                cursor.execute(f"""
                    GRANT SELECT, INSERT, UPDATE, DELETE,
                          CREATE, ALTER, DROP, INDEX, REFERENCES
                    ON florenza.*
                    TO 'florenza_app'@'{host}'
                """)

    stage = "Validacao das novas credenciais"

    with pymysql.connect(
        host="127.0.0.1",
        port=3306,
        user="florenza_app",
        password=new_password,
        database="florenza",
        charset="utf8mb4",
        connect_timeout=10
    ) as connection:
        with connection.cursor() as cursor:
            cursor.execute("SELECT DATABASE(), CURRENT_USER()")
            database, account = cursor.fetchone()

    stage = "Atualizacao do arquivo .env"

    env_file.touch(exist_ok=True)

    for key, value in {
        "DB_HOST": "127.0.0.1",
        "DB_PORT": "3306",
        "DB_NAME": "florenza",
        "DB_USER": "florenza_app",
        "DB_PASSWORD": new_password
    }.items():
        set_key(str(env_file), key, value, quote_mode="always")

    print("Banco:", database)
    print("Conta:", account)
    print("Credenciais atualizadas com sucesso.")

except pymysql.MySQLError as error:
    print("Falha na etapa:", stage)
    print("Codigo MySQL:", error.args[0])
    raise SystemExit(1)