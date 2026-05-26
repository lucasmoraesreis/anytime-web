import sqlite3

# Mapa de correções manuais para os casos mais gritantes de mojibake (UTF-8 mal interpretado)
FIX_MAP = {
    "": "çã",
    "": "ã",
    "": "ç",
    "": "é",
    "": "í",
    "": "ó",
    "": "ú",
    "": "Á",
    "": "É",
    "": "Í",
    "": "Ó",
    "": "Ú",
    "": "à",
    "": "ê",
    "": "õ",
    "": "â",
    "Manuteno": "Manutenção",
    "Verificao": "Verificação",
    "Instalao": "Instalação",
    "Execuo": "Execução",
    "Manutencao": "Manutenção",
    "Verificacao": "Verificação",
}

def attempt_fix(text):
    if not text:
        return text
    
    # Tentativa 1: Auto-recuperação de codificação dupla (Latin1 -> UTF-8)
    try:
        # Codifica como latin1 (provável fonte) e decodifica como utf-8
        # Mas no SQLite as strings já estão em "UTF-8" (possivelmente com bytes inválidos)
        # Então precisamos codificá-las como 'raw' (ou latin1) e tentar limpar.
        tested = text.encode('cp1252', errors='ignore').decode('utf-8')
        if '\ufffd' not in tested:
            return tested
    except:
        pass

    # Tentativa 2: Mapeamento manual de sequências corrompidas comuns detectadas no print
    fixed = text
    # O print mostra "Manuteno"
    fixed = fixed.replace("", "çã") # Caso clássico de Latin1 ção -> UTF-8
    fixed = fixed.replace("", "ç")   # ou ã ou é...
    
    # Como o print mostra explicitamente o caractere de substituição,
    # vamos usar uma lógica baseada em palavras conhecidas para os casos mais comuns
    fixes = [
        ("Manuten", "Manutenção"),
        ("Verifica", "Verificação"),
        ("Instala", "Instalação"),
        ("Descri", "Descrição"),
        ("atua", "atualização"),
        ("configura", "configuração"),
    ]
    
    for broken, correct in fixes:
        if broken in fixed and ("" in fixed or "" in fixed):
            # Tenta reconstruir a palavra
            import re
            fixed = re.sub(broken + r"[|||||||]+[a-z]*", correct, fixed, flags=re.IGNORECASE)

    return fixed

def run_preview():
    conn = sqlite3.connect('e:/Area de trabalho/Site anytime/database/anytime.db')
    cursor = conn.cursor()
    
    print("--- PREVIEW DE CORREÇÕES (Top 20) ---")
    cursor.execute("SELECT co_seq_ordem_servico, ds_problema FROM tb_ordem_servico WHERE ds_problema LIKE '%\ufffd%' LIMIT 20")
    rows = cursor.fetchall()
    
    for row in rows:
        os_id, problem = row
        fixed = attempt_fix(problem)
        print(f"ID {os_id}:")
        print(f"  ORIG: {problem.encode('ascii', 'replace').decode()}")
        print(f"  FIX : {fixed}")
        print("-" * 20)
        
    conn.close()

if __name__ == "__main__":
    run_preview()
