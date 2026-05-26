import sqlite3
import re

# Dicionário de substituição de palavras comuns corrompidas (Baseado em observação)
WORD_FIXES = {
    r"Manuten[?|\s]*[ao]+[oe]s?": "Manutenção",
    r"Manuten[?|\s]*[ao]+[e]s": "Manutenções",
    r"esta[?|\s]*[ao]+o": "estação",
    r"Verifica[?|\s]*[ao]+o": "Verificação",
    r"Instala[?|\s]*[ao]+o": "Instalação",
    r"configura[?|\s]*[ao]+o": "configuração",
    r"descri[?|\s]*[ao]+o": "descrição",
    r"solicita[?|\s]*[ao]+o": "solicitação",
    r"m[?|\s]*quina": "máquina",
    r"servi[?|\s]*o": "serviço",
    r"per[?|\s]*odo": "período",
    r"f[?|\s]*rias": "férias",
    r"usu[?|\s]*rio": "usuário",
    r"padr[?|\s]*o": "padrão",
    r"atenciosament[?|\s]*": "atenciosamente",
    r"reabert[?|\s]*": "reaberto",
    r"conclu[?|\s]*do": "concluído",
    r"atua[?|\s]*[ao]*o": "atualização",
}

def clean_text(text):
    if not text:
        return text
    
    # Substituir o caractere de substituição por um marcador neutro temporário para facilitar o regex
    fixed = text.replace('\ufffd', '?')
    
    # 1. Aplicar correções de palavras conhecidas
    for pattern, replacement in WORD_FIXES.items():
        fixed = re.sub(pattern, replacement, fixed, flags=re.IGNORECASE)
        
    # 2. Correções genéricas de caracteres comuns que sobraram
    fixed = fixed.replace('??o', 'ção')
    fixed = fixed.replace('?o', 'ão')
    fixed = fixed.replace('? ', 'á ')
    fixed = fixed.replace('p?', 'pá')
    
    return fixed

def run_cleanup():
    db_path = 'e:/Area de trabalho/Site anytime/database/anytime.db'
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Tabelas e colunas CONFIRMADAS via list_cols.py
    targets = [
        ("tb_ordem_servico", "co_seq_ordem_servico", ["ds_problema", "ds_sugestao"]),
        ("tb_intervencao", "co_seq_intervencao", ["ds_observacao"]),
        ("tb_pessoa", "co_seq_pessoa", ["no_pessoa"]),
        ("tb_pessoa_juridica", "co_seq_pessoa_juridica", ["no_razao_social", "no_fantasia", "ds_endereco", "ds_bairro", "ds_cidade"])
    ]
    
    log_path = 'e:/Area de trabalho/Site anytime/database/fix_log.txt'
    with open(log_path, 'w', encoding='utf-8') as f:
        f.write("LOG DE CORREÇÃO DE ENCODING (EXECUTADO)\n\n")
        
        for table, pk, cols in targets:
            f.write(f"PROCESSANDO TABELA: {table}\n")
            cursor.execute(f"SELECT {pk}, {', '.join(cols)} FROM {table}")
            rows = cursor.fetchall()
            
            updates = []
            for row in rows:
                id_val = row[0]
                new_vals = []
                changed = False
                
                for i, col_name in enumerate(cols):
                    original = row[i+1]
                    if original:
                        fixed = clean_text(original)
                        if fixed != original:
                            changed = True
                            f.write(f"  [{table} {id_val}] {col_name}: {original[:50]} -> {fixed[:50]}\n")
                        new_vals.append(fixed)
                    else:
                        new_vals.append(None)
                
                if changed:
                    set_clause = ", ".join([f"{c} = ?" for c in cols])
                    updates.append((*new_vals, id_val))
            
            if updates:
                f.write(f"  EXECUTANDO {len(updates)} ATUALIZAÇÕES EM {table}...\n")
                cursor.executemany(f"UPDATE {table} SET {set_clause} WHERE {pk} = ?", updates)
                conn.commit()
            f.write("\n")
            
    conn.close()
    print(f"Cleanup completo. Veja log em: {log_path}")

if __name__ == "__main__":
    run_cleanup()
