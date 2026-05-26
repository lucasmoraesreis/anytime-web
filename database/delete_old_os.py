import sqlite3
import re
from datetime import datetime

db_path = r'E:\Area de trabalho\Site anytime\database\anytime.db'

conn = sqlite3.connect(db_path)
conn.execute("PRAGMA foreign_keys = ON;") # Enforce to see if it cascades, but we'll do manually
cursor = conn.cursor()

cursor.execute("SELECT co_seq_ordem_servico, nu_chamado, dt_inicio FROM tb_ordem_servico")
rows = cursor.fetchall()

to_delete = []

for r in rows:
    os_id, nu_chamado, dt_inicio = r
    
    # Check by nu_chamado first
    match = re.search(r'/(\d{4})$', str(nu_chamado).strip())
    if match:
        year = int(match.group(1))
        if year <= 2024:
            to_delete.append(os_id)
            continue
    
    # If no nu_chamado match, check by dt_inicio
    if dt_inicio:
        try:
            if isinstance(dt_inicio, (int, float)):
                dt = datetime.fromtimestamp(dt_inicio / 1000.0)
                if dt.year <= 2024:
                    to_delete.append(os_id)
            else:
                if '2024' in str(dt_inicio) or '2023' in str(dt_inicio) or '2022' in str(dt_inicio) or '2021' in str(dt_inicio) or '2020' in str(dt_inicio):
                    to_delete.append(os_id)
        except:
            pass

print(f"Encontradas {len(to_delete)} Ordens de Serviço de 2024 ou anteriores.")

if len(to_delete) > 0:
    # Delete in batches to avoid too many variables in SQLite
    # 999 limit per query
    BATCH_SIZE = 500
    
    deleted_os = 0
    deleted_interventions = 0
    deleted_comments = 0
    deleted_agendas = 0
    deleted_exclusions = 0
    deleted_adicionais = 0

    for i in range(0, len(to_delete), BATCH_SIZE):
        batch = to_delete[i:i+BATCH_SIZE]
        placeholders = ','.join(['?'] * len(batch))
        
        # 1. Delete child records
        cursor.execute(f"DELETE FROM tb_intervencao WHERE co_ordem_servico IN ({placeholders})", batch)
        deleted_interventions += cursor.rowcount
        
        cursor.execute(f"DELETE FROM tb_comentario WHERE co_ordem_servico IN ({placeholders})", batch)
        deleted_comments += cursor.rowcount
        
        cursor.execute(f"DELETE FROM tb_agenda WHERE co_ordem_servico IN ({placeholders})", batch)
        deleted_agendas += cursor.rowcount
        
        cursor.execute(f"DELETE FROM tb_os_exclusao WHERE co_ordem_servico IN ({placeholders})", batch)
        deleted_exclusions += cursor.rowcount
        
        cursor.execute(f"DELETE FROM rl_ordem_tecnico WHERE co_ordem_servico IN ({placeholders})", batch)
        deleted_adicionais += cursor.rowcount
        
        # 2. Delete parent OS
        cursor.execute(f"DELETE FROM tb_ordem_servico WHERE co_seq_ordem_servico IN ({placeholders})", batch)
        deleted_os += cursor.rowcount
        
    conn.commit()
    print(f"Deletado com sucesso:")
    print(f"- OS: {deleted_os}")
    print(f"- Intervenções: {deleted_interventions}")
    print(f"- Comentários: {deleted_comments}")
    print(f"- Agendas: {deleted_agendas}")
    print(f"- Exclusões: {deleted_exclusions}")
    print(f"- Técnicos Adicionais: {deleted_adicionais}")

conn.close()
