import sqlite3
import re

# Dicionário de substituição de palavras comuns corrompidas
WORD_FIXES = {
    r"Manuten[?|]+o": "Manutenção",
    r"Manuten[?|]+es": "Manutenções",
    r"esta[?|]+o": "estação",
    r"esta[?|]+es": "estações",
    r"Verifica[?|]+o": "Verificação",
    r"Verifica[?|]+es": "Verificações",
    r"Instala[?|]+o": "Instalação",
    r"Instala[?|]+es": "Instalações",
    r"m[?|]+quina": "máquina",
    r"m[?|]+quinas": "máquinas",
    r"configura[?|]+o": "configuração",
    r"configura[?|]+es": "configurações",
    r"descri[?|]+o": "descrição",
    r"exclus[?|]+o": "exclusão",
    r"atendiment[?|]+o": "atendimento",
    r"solicita[?|]+o": "solicitação",
    r"solicita[?|]+es": "solicitações",
    r"per[?|]+odo": "período",
    r"f[?|]+rias": "férias",
    r"antiv[?|]+rus": "antivírus",
    r"mec[?|]+nico": "mecânico",
    r"hor[?|]+rio": "horário",
    r"usu[?|]+rio": "usuário",
    r"usu[?|]+rios": "usuários",
    r"relat[?|]+rio": "relatório",
    r"relat[?|]+rios": "relatórios",
    r"necess[?|]+rio": "necessário",
    r"atua[?|]+o": "atuação",
    r"atua[?|]+es": "atuações",
    r"servi[?|]+o": "serviço",
    r"servi[?|]+os": "serviços",
    r"Pr[?|]+zados": "Prezados",
    r"atenciosament[?|]": "atenciosamente",
    r"Jos[?|]": "José",
    r"pr[?|]+prio": "próprio",
    r"padr[?|]+o": "padrão",
    r"limpez[?|]": "limpeza",
    r"organiza[?|]+o": "organização",
    r"reabert[?|]": "reaberto",
    r"conclu[?|]+do": "concluído",
}

# Mapa de caracteres isolados corrompidos
CHAR_FIXES = {
    "": "çã",
    "": "ão",
    "": "ç",
    "": "ã",
    "": "é",
    "": "á",
    "": "í",
    "": "ó",
    "": "ú",
    "": "ê",
    "": "ô",
    "": "â",
}

def clean_text(text):
    if not text:
        return text
    
    fixed = text
    
    # 1. Aplicar correções de palavras conhecidas (via Regex para pegar variações de ? ou )
    for pattern, replacement in WORD_FIXES.items():
        fixed = re.sub(pattern, replacement, fixed, flags=re.IGNORECASE)
        
    # 2. Aplicar correções de caracteres isolados no que sobrou
    # Procurar por sequências de  ou ? que sobraram
    fixed = fixed.replace("??", "çã") # Geralmente ?? no final de Manuten??o
    
    # Fallback: se ainda houver o caractere de substituição, tentar um mapeamento agressivo
    # Note: \ufffd é o caractere 
    if '' in fixed:
        for broken, correct in CHAR_FIXES.items():
            fixed = fixed.replace(broken, correct)
            
    return fixed

def run_preview():
    conn = sqlite3.connect('e:/Area de trabalho/Site anytime/database/anytime.db')
    cursor = conn.cursor()
    
    print("--- PREVIEW DE CORREÇÕES V3 (Foco em Português) ---")
    # Buscar registros que tenham ? ou 
    cursor.execute("SELECT co_seq_ordem_servico, ds_problema FROM tb_ordem_servico WHERE ds_problema LIKE '%?%' OR ds_problema LIKE '%\ufffd%' LIMIT 30")
    rows = cursor.fetchall()
    
    for row in rows:
        os_id, problem = row
        fixed = clean_text(problem)
        if problem != fixed:
            print(f"ID {os_id}:")
            print(f"  ORIG: {problem[:100].replace('\ufffd', '[?]')}...")
            print(f"  FIX : {fixed[:100]}...")
            print("-" * 20)
        
    conn.close()

if __name__ == "__main__":
    run_preview()
