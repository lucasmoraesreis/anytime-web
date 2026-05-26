import sqlite3
import os

db_path = r'E:\Area de trabalho\Site anytime\database\anytime.db'
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Check total interventions
cursor.execute("SELECT COUNT(*) FROM tb_intervencao")
total_interventions = cursor.fetchone()[0]
print(f"Total interventions in db: {total_interventions}")

# Check total OS
cursor.execute("SELECT COUNT(*) FROM tb_ordem_servico")
total_os = cursor.fetchone()[0]
print(f"Total OS in db: {total_os}")

# Check a sample of interventions
cursor.execute("SELECT co_seq_intervencao, co_ordem_servico FROM tb_intervencao LIMIT 5")
print("Sample interventions:")
for row in cursor.fetchall():
    print(row)

# Check some 2026 OS IDs
cursor.execute("SELECT co_seq_ordem_servico, nu_chamado FROM tb_ordem_servico WHERE nu_chamado LIKE '%2026' LIMIT 5")
print("Sample 2026 OS:")
for row in cursor.fetchall():
    print(row)

conn.close()
