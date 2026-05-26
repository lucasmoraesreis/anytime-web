import sqlite3
import json
from datetime import datetime
import os

db_path = r'E:\Area de trabalho\Site anytime\database\anytime.db'

# Connect to database
conn = sqlite3.connect(db_path)
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

cursor.execute("SELECT * FROM tb_ordem_servico")
all_os = cursor.fetchall()

def format_date(val):
    if not val:
        return 'N/A'
    try:
        if isinstance(val, (int, float)):
            dt = datetime.fromtimestamp(val / 1000.0)
            return dt.strftime('%d/%m/%Y %H:%M:%S')
        else:
            return str(val)
    except:
        return str(val)

def is_2026_os(nu_chamado):
    if not nu_chamado:
        return False
    # Filtra as OS que realmente tem 2026 no nu_chamado (ex: 0002/2026)
    return str(nu_chamado).strip().endswith('2026')

os_2026 = []
for row in all_os:
    row_dict = dict(row)
    if is_2026_os(row_dict.get('nu_chamado')):
        os_2026.append(row_dict)

print(f"Found {len(os_2026)} Service Orders in 2026.")

# Get interventions for these OS
results = []
for os_row in os_2026:
    os_id = os_row['co_seq_ordem_servico']
    cursor.execute("""
        SELECT i.*, f.co_pessoa, (SELECT no_pessoa FROM tb_pessoa WHERE co_seq_pessoa = f.co_pessoa) as nome_tecnico
        FROM tb_intervencao i
        LEFT JOIN tb_funcionario f ON i.co_funcionario = f.co_seq_funcionario
        WHERE i.co_ordem_servico = ?
    """, (os_id,))
    interventions = [dict(r) for r in cursor.fetchall()]
    
    os_row['interventions'] = interventions
    results.append(os_row)

with open('os_2026_export.json', 'w', encoding='utf-8') as f:
    json.dump(results, f, ensure_ascii=False, indent=2)

print("Export completed to os_2026_export.json")

# generate a readable markdown report
with open('os_2026_report.md', 'w', encoding='utf-8') as f:
    f.write("# Relatório de Ordens de Serviço (2026)\n\n")
    for os_item in results:
        f.write(f"## OS: {os_item.get('nu_chamado')} (ID: {os_item.get('co_seq_ordem_servico')})\n")
        f.write(f"- **Início:** {format_date(os_item.get('dt_inicio'))}\n")
        f.write(f"- **Fechamento:** {format_date(os_item.get('dt_fechamento'))}\n")
        f.write(f"- **Problema:** {os_item.get('ds_problema')}\n")
        f.write(f"- **Status Resolvido:** {os_item.get('st_resolvido')}\n")
        
        intervs = os_item.get('interventions', [])
        if not intervs:
            f.write("- **Intervenções:** Nenhuma\n")
        else:
            f.write("- **Intervenções:**\n")
            for inv in intervs:
                f.write(f"  - **Data:** {format_date(inv.get('dt_intervencao'))}\n")
                f.write(f"  - **Técnico:** {inv.get('nome_tecnico')} (ID Func: {inv.get('co_funcionario')})\n")
                f.write(f"  - **Início/Fim:** {inv.get('hr_inicio')} - {inv.get('hr_fim')}\n")
                f.write(f"  - **Observação:** {inv.get('ds_observacao')}\n")
                f.write(f"  - **Deslocamento:** {inv.get('nu_deslocamento')} km\n\n")
        
        f.write("---\n\n")

print("Report generated at os_2026_report.md")
conn.close()
