import sqlite3

def list_cols():
    conn = sqlite3.connect('e:/Area de trabalho/Site anytime/database/anytime.db')
    cursor = conn.cursor()
    
    tables = ["tb_pessoa", "tb_pessoa_juridica", "tb_ordem_servico", "tb_intervencao"]
    for table in tables:
        print(f"Table: {table}")
        cursor.execute(f"PRAGMA table_info({table})")
        cols = cursor.fetchall()
        for col in cols:
            print(f"  {col[1]} ({col[2]})")
            
    conn.close()

if __name__ == "__main__":
    list_cols()
