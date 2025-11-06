## Como rodar:

1. Suba o mock (validated):

```bash
npx tsx mock-scale-server.ts --port 4001 --mode validated --verbose
# (ou com frame após Z/T)
# npx ts-node mock-scale-server.ts --port 4001 --mode validated --emitOnZT --verbose
```

2. Teste o cliente:

```bash
# leitura validada (W)
npx ts-node cli.ts --host 127.0.0.1 --port 4001 --cmd W --verbose

# zero (Z)
npx ts-node cli.ts --host 127.0.0.1 --port 4001 --cmd Z --verbose

# auto-tare (T)
npx ts-node cli.ts --host 127.0.0.1 --port 4001 --cmd T --verbose
```