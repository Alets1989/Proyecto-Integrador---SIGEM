import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { Button, Card, EmptyState } from '../components/ui'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-md">
        <EmptyState
          icon={<Compass className="h-5 w-5" />}
          title="Pagina no encontrada"
          description="La ruta que buscas no existe o fue movida."
          action={
            <Link to="/">
              <Button size="sm">Volver al panel</Button>
            </Link>
          }
        />
      </Card>
    </div>
  )
}
