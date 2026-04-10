import styles from './HowItWorks.module.css'

const steps = [
  { num: '01', title: 'Escolha o pacote', desc: 'Selecione a quantidade de WCoins ideal para o seu estilo de jogo.' },
  { num: '02', title: 'Crie sua conta', desc: 'Faça login ou registre-se em poucos segundos com e-mail e WhatsApp.' },
  { num: '03', title: 'Finalize o pagamento', desc: 'Pague com segurança pelo método disponível.' },
  { num: '04', title: 'Receba seu código', desc: 'Acesse seu perfil e use o código de WCoin no Mu Online.' },
]

export default function HowItWorks() {
  return (
    <section className={styles.section} aria-label="Como funciona">
      <div className="container">
        <div className="section-header">
          <h2 className="heading-lg">Como <span className="gradient-purple">funciona</span></h2>
        </div>

        <ol className={styles.steps} aria-label="Passos para comprar WCoins">
          {steps.map((s) => (
            <li key={s.num} className={styles.step}>
              <div className={styles.stepNum} aria-hidden="true">{s.num}</div>
              <div className={styles.connector} aria-hidden="true" />
              <h3 className={styles.stepTitle}>{s.title}</h3>
              <p className={styles.stepDesc}>{s.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
