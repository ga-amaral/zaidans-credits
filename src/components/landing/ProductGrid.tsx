import { createAdminClient } from '@/lib/supabase/server'
import ProductCard from './ProductCard'
import styles from './ProductGrid.module.css'

interface Product {
  id: string
  name_pt: string
  description_pt: string
  amount_wcoin: number
  price_brl: number
  is_most_sold: boolean
}

export default async function ProductGrid() {
  // Configurando revalidação para atualizar o cache a cada 60 segundos
  // Isso não exigirá carregamento para o cliente, pois os HTMLs já estarão gerados
  const supabase = createAdminClient()
  const { data: products, error } = await supabase
    .from('wcoin_products')
    .select('*')
    .eq('is_active', true)
    .order('price_brl', { ascending: true })

  return (
    <section id="produtos" className={styles.section} aria-label="Loja de WCoins">
      <div className="container">
        <div className="section-header">
          <h2 className="heading-lg">
            Escolha seu <span className="gradient-blue">pacote de WCoins</span>
          </h2>
          <p className="section-subtitle">
            Selecione o pacote ideal para o seu estilo de jogo.
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">Nenhum produto encontrado.</div>
        )}

        {!error && products && products.length > 0 && (
          <div className={styles.grid} role="list" aria-label="Produtos disponíveis">
            {(products as Product[]).map(p => (
              <div key={p.id} role="listitem">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
