import sqlite3

def check_encoding():
    conn = sqlite3.connect('e:/Area de trabalho/Site anytime/database/anytime.db')
    cursor = conn.cursor()
    
    print("Checking tb_ordem_servico descriptions...")
    cursor.execute("SELECT co_seq_ordem_servico, ds_problema FROM tb_ordem_servico WHERE ds_problema LIKE '%\ufffd%' OR ds_problema LIKE '%\xc3%' LIMIT 20")
    rows = cursor.fetchall()
    
    if not rows:
        print("No obviously corrupted rows found with standard patterns.")
    else:
        for row in rows:
            os_id, problem = row
            print(f"ID {os_id}: {problem}")
            
    conn.close()

if __name__ == "__main__":
    check_encoding()
