"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
var client_1 = require("@prisma/client");
var fs_1 = __importDefault(require("fs"));
var path_1 = __importDefault(require("path"));
var prisma = new client_1.PrismaClient();
function main() {
    return __awaiter(this, void 0, void 0, function () {
        // Parses COPY blocks from a PostgreSQL dump
        function extractTableData(tableName) {
            var startStr = "COPY public.".concat(tableName, " (");
            var startIndex = content.indexOf(startStr);
            if (startIndex === -1)
                return [];
            var endHeaderIndex = content.indexOf('FROM stdin;\n', startIndex);
            if (endHeaderIndex === -1)
                return [];
            var headerLine = content.substring(startIndex + startStr.length, content.indexOf(')', startIndex));
            var columns = headerLine.split(',').map(function (c) { return c.trim(); });
            var dataStartIndex = endHeaderIndex + 12;
            var dataEndIndex = content.indexOf('\\.', dataStartIndex);
            var dataBlock = content.substring(dataStartIndex, dataEndIndex).trim();
            if (!dataBlock)
                return [];
            var rows = dataBlock.split('\n');
            return rows.map(function (rowStr) {
                var values = rowStr.split('\t');
                var rowObj = {};
                columns.forEach(function (col, i) {
                    var val = values[i];
                    if (val === '\\N') {
                        val = null; // null representation in pg_dump
                    }
                    else if (val === 't') {
                        val = true;
                    }
                    else if (val === 'f') {
                        val = false;
                    }
                    rowObj[col] = val;
                });
                return rowObj;
            });
        }
        var dumpPath, content, pessoas, dnPessoasJuridicas, dnPessoasUsuarios, rl_upj, tp_func, funcionarios, _i, pessoas_1, p, _a, dnPessoasJuridicas_1, pj, _b, tp_func_1, tf, _c, funcionarios_1, f, importedUsers, _d, dnPessoasUsuarios_1, u, _e, rl_upj_1, rl;
        return __generator(this, function (_f) {
            switch (_f.label) {
                case 0:
                    dumpPath = path_1.default.resolve(process.cwd(), 'site completo/www/vhosts/suporte.sql');
                    if (!fs_1.default.existsSync(dumpPath)) {
                        throw new Error('Dump file not found: ' + dumpPath);
                    }
                    console.log('Reading dump file...');
                    content = fs_1.default.readFileSync(dumpPath, 'utf8');
                    // 1. Extract Fundamental Tables
                    console.log('Parsing tables...');
                    pessoas = extractTableData('tb_pessoa');
                    dnPessoasJuridicas = extractTableData('tb_pessoa_juridica');
                    dnPessoasUsuarios = extractTableData('tb_usuario');
                    rl_upj = extractTableData('rl_usuario_pessoa_juridica');
                    tp_func = extractTableData('tb_tipo_funcionario');
                    funcionarios = extractTableData('tb_funcionario');
                    console.log("Extracted: \n    tb_pessoa: ".concat(pessoas.length, " \n    tb_pessoa_juridica: ").concat(dnPessoasJuridicas.length, " \n    tb_usuario: ").concat(dnPessoasUsuarios.length, "\n    tb_tipo_funcionario: ").concat(tp_func.length, "\n    tb_funcionario: ").concat(funcionarios.length, "\n  "));
                    if (dnPessoasUsuarios.length === 0) {
                        console.error('No users found in dump!');
                        return [2 /*return*/];
                    }
                    // Insert Logic (Prisma)
                    // Ensure we delete backwards to avoid FK errors if rerunning
                    console.log('Wiping existing data for fresh seed...');
                    return [4 /*yield*/, prisma.rl_usuario_pessoa_juridica.deleteMany({})];
                case 1:
                    _f.sent();
                    return [4 /*yield*/, prisma.tb_funcionario.deleteMany({})];
                case 2:
                    _f.sent();
                    return [4 /*yield*/, prisma.tb_usuario.deleteMany({})];
                case 3:
                    _f.sent();
                    return [4 /*yield*/, prisma.tb_pessoa.deleteMany({})];
                case 4:
                    _f.sent();
                    return [4 /*yield*/, prisma.tb_pessoa_juridica.deleteMany({})];
                case 5:
                    _f.sent();
                    return [4 /*yield*/, prisma.tb_tipo_funcionario.deleteMany({})];
                case 6:
                    _f.sent();
                    console.log('Inserting into PostgreSQL via Prisma...');
                    _i = 0, pessoas_1 = pessoas;
                    _f.label = 7;
                case 7:
                    if (!(_i < pessoas_1.length)) return [3 /*break*/, 10];
                    p = pessoas_1[_i];
                    return [4 /*yield*/, prisma.tb_pessoa.create({
                            data: {
                                co_seq_pessoa: parseInt(p.co_seq_pessoa),
                                no_pessoa: p.no_pessoa || 'Sem Nome',
                                nu_cpf: p.nu_cpf,
                                ds_email: p.ds_email,
                                dt_cadastro: p.dt_cadastro ? new Date(p.dt_cadastro) : undefined
                            }
                        })];
                case 8:
                    _f.sent();
                    _f.label = 9;
                case 9:
                    _i++;
                    return [3 /*break*/, 7];
                case 10:
                    _a = 0, dnPessoasJuridicas_1 = dnPessoasJuridicas;
                    _f.label = 11;
                case 11:
                    if (!(_a < dnPessoasJuridicas_1.length)) return [3 /*break*/, 14];
                    pj = dnPessoasJuridicas_1[_a];
                    return [4 /*yield*/, prisma.tb_pessoa_juridica.create({
                            data: {
                                co_seq_pessoa_juridica: parseInt(pj.co_seq_pessoa_juridica),
                                no_razao_social: pj.no_razao_social,
                                no_fantasia: pj.no_fantasia,
                                nu_cnpj: pj.nu_cnpj || '0000',
                                st_fornecedor: pj.st_fornecedor || 'N'
                            }
                        })];
                case 12:
                    _f.sent();
                    _f.label = 13;
                case 13:
                    _a++;
                    return [3 /*break*/, 11];
                case 14:
                    _b = 0, tp_func_1 = tp_func;
                    _f.label = 15;
                case 15:
                    if (!(_b < tp_func_1.length)) return [3 /*break*/, 18];
                    tf = tp_func_1[_b];
                    return [4 /*yield*/, prisma.tb_tipo_funcionario.create({
                            data: {
                                co_seq_tipo_funcionario: parseInt(tf.co_seq_tipo_funcionario),
                                ds_tipo_funcionario: tf.ds_tipo_funcionario
                            }
                        })];
                case 16:
                    _f.sent();
                    _f.label = 17;
                case 17:
                    _b++;
                    return [3 /*break*/, 15];
                case 18:
                    _c = 0, funcionarios_1 = funcionarios;
                    _f.label = 19;
                case 19:
                    if (!(_c < funcionarios_1.length)) return [3 /*break*/, 22];
                    f = funcionarios_1[_c];
                    return [4 /*yield*/, prisma.tb_funcionario.create({
                            data: {
                                co_seq_funcionario: parseInt(f.co_seq_funcionario),
                                co_pessoa: parseInt(f.co_pessoa),
                                co_tipo_funcionario: f.co_tipo_funcionario ? parseInt(f.co_tipo_funcionario) : null,
                                tp_funcionario: f.tp_funcionario || 'F',
                                nu_salario_base: f.nu_salario_base ? parseFloat(f.nu_salario_base) : null,
                                st_ativo: f.st_ativo || 'S'
                            }
                        })];
                case 20:
                    _f.sent();
                    _f.label = 21;
                case 21:
                    _c++;
                    return [3 /*break*/, 19];
                case 22:
                    importedUsers = 0;
                    _d = 0, dnPessoasUsuarios_1 = dnPessoasUsuarios;
                    _f.label = 23;
                case 23:
                    if (!(_d < dnPessoasUsuarios_1.length)) return [3 /*break*/, 26];
                    u = dnPessoasUsuarios_1[_d];
                    return [4 /*yield*/, prisma.tb_usuario.create({
                            data: {
                                co_seq_usuario: parseInt(u.co_seq_usuario),
                                co_pessoa: parseInt(u.co_pessoa),
                                ds_login: u.ds_login,
                                ds_senha: u.ds_senha, // MD5 legacy hash as requested
                                st_ativo: u.st_ativo || 'S'
                            }
                        })];
                case 24:
                    _f.sent();
                    importedUsers++;
                    _f.label = 25;
                case 25:
                    _d++;
                    return [3 /*break*/, 23];
                case 26:
                    _e = 0, rl_upj_1 = rl_upj;
                    _f.label = 27;
                case 27:
                    if (!(_e < rl_upj_1.length)) return [3 /*break*/, 30];
                    rl = rl_upj_1[_e];
                    return [4 /*yield*/, prisma.rl_usuario_pessoa_juridica.create({
                            data: {
                                co_seq_rl: parseInt(rl.co_seq_rl),
                                co_usuario: parseInt(rl.co_usuario),
                                co_pessoa_juridica: parseInt(rl.co_pessoa_juridica)
                            }
                        })];
                case 28:
                    _f.sent();
                    _f.label = 29;
                case 29:
                    _e++;
                    return [3 /*break*/, 27];
                case 30:
                    console.log("\u2705 Seed Completed Successfully! Imported ".concat(importedUsers, " Users."));
                    return [2 /*return*/];
            }
        });
    });
}
main().catch(function (e) {
    console.error("Critical Error Executing Seed:", e);
    process.exit(1);
}).finally(function () { return __awaiter(void 0, void 0, void 0, function () {
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, prisma.$disconnect()];
            case 1:
                _a.sent();
                return [2 /*return*/];
        }
    });
}); });
