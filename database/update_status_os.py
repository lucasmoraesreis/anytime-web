import sqlite3

db_path = r'E:\Area de trabalho\Site anytime\database\anytime.db'

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Ver quantas OS têm intervenções e estão com st_resolvido != 'S'
cursor.execute("""
    SELECT COUNT(*) 
    FROM tb_ordem_servico 
    WHERE co_seq_ordem_servico IN (SELECT DISTINCT co_ordem_servico FROM tb_intervencao)
    AND st_resolvido != 'S'
""")
count_before = cursor.fetchone()[0]

print(f"OS com intervenção e NÃO resolvidas (antes da atualização): {count_before}")

# Atualizar essas OS para 'S'
cursor.execute("""
    UPDATE tb_ordem_servico 
    SET st_resolvido = 'S'
    WHERE co_seq_ordem_servico IN (SELECT DISTINCT co_ordem_servico FROM tb_intervencao)
""")
conn.commit()

# Confirmar
cursor.execute("""
    SELECT COUNT(*) 
    FROM tb_ordem_servico 
    WHERE co_seq_ordem_servico IN (SELECT DISTINCT co_ordem_servico FROM tb_intervencao)
    AND st_resolvido != 'S'
""")
count_after = cursor.fetchone()[0]

print(f"OS com intervenção e NÃO resolvidas (depois da atualização): {count_after}")

conn.close()
