from getpass import getpass
from pathlib import Path
from secrets import token_urlsafe

import pymysql

backend_dir = Path(__file__).resolve().parents[1]
env_file = backend_dir / ".env"

if env_file.exists():
    raise SystemExit("O arquivo .env ja existe. Nenhuma configuracao foi alterada.")

admin_user = input("Usuario administrador MySQL [root]: ").strip() or "root"
admin_password = getpass("Senha do administrador (Enter se vazia): ")

app_password = token_urlsafe(36)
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
            version = cursor.fetchone()[0]

            print(f"Servidor: {version}")

            stage = "Verificacao dos usuarios"

            cursor.execute(
                "SELECT COUNT(*) FROM mysql.user WHERE User = %s "
                "AND Host IN ('localhost', '127.0.0.1')",
                ("florenza_app",)
            )

            if cursor.fetchone()[0]:
                raise SystemExit(
                    "O usuario florenza_app ja existe. Nenhuma credencial foi substituida."
                )

            stage = "Criacao do banco"

            cursor.execute("""
                CREATE DATABASE IF NOT EXISTS florenza
                CHARACTER SET utf8mb4
                COLLATE utf8mb4_unicode_ci
            """)

            for host in ("localhost", "127.0.0.1"):
                stage = f"Criacao do usuario local {host}"

                cursor.execute(
                    f"CREATE USER 'florenza_app'@'{host}' IDENTIFIED BY %s",
                    (app_password,)
                )

                stage = f"Configuracao das permissoes {host}"

                cursor.execute(f"""
                    GRANT SELECT, INSERT, UPDATE, DELETE,
                          CREATE, ALTER, DROP, INDEX, REFERENCES
                    ON florenza.*
                    TO 'florenza_app'@'{host}'
                """)

    stage = "Teste do usuario da aplicacao"

    with pymysql.connect(
        host="127.0.0.1",
        port=3306,
        user="florenza_app",
        password=app_password,
        database="florenza",
        charset="utf8mb4",
        connect_timeout=10
    ) as connection:
        with connection.cursor() as cursor:
            cursor.execute("SELECT DATABASE(), CURRENT_USER()")
            database, account = cursor.fetchone()

    with env_file.open("x", encoding="utf-8") as file:
        file.write(
            f"APP_NAME=Florenza API\n"
            f"APP_VERSION=0.1.0\n"
            f"APP_ENV=development\n"
            f"DB_HOST=127.0.0.1\n"
            f"DB_PORT=3306\n"
            f"DB_NAME=florenza\n"
            f"DB_USER=florenza_app\n"
            f"DB_PASSWORD={app_password}\n"
        )

    print(f"Banco conectado: {database}")
    print(f"Usuario conectado: {account}")
    print("Configuracao salva em backend/.env.")
    print("Banco configurado com sucesso.")

except pymysql.MySQLError as error:
    code = error.args[0] if error.args else "desconhecido"

    raise SystemExit(
        f"Falha na etapa: {stage}. Codigo MySQL: {code}"
    )