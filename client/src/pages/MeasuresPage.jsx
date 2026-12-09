import { useForm } from 'react-hook-form'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { clientService } from '../services/clientService'
import { measureService } from '../services/measureService'
import toast from 'react-hot-toast'
import { ArrowLeft, Save, FileText } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import clsx from 'clsx'

// ── Campo de medida individual ────────────────────────
const measurementGroups = ['upper', 'arms', 'pants', 'lower']

function MeasureField({ label, register, name, description, previous, error }) {
  const [group, field] = name.split('.')
  const max = group === 'upper' && field.startsWith('contorno') && field !== 'contornoCuello'
    ? 200
    : ['upper', 'arms'].includes(group) ? 100 : 200
  const helpId = name + '-help'
  const errorId = name + '-error'
  return (
    <div className="space-y-1">
      <label htmlFor={name} className="measure-label">{label}</label>
      <p id={helpId} className="text-xs text-gray-600">{description}</p>
      <div className="relative">
        <input
          {...register(name, {
            valueAsNumber: true,
            min: { value: 0, message: 'Introduce un valor mayor o igual a 0.' },
            max: { value: max, message: 'El máximo es ' + max + ' cm.' },
          })}
          id={name}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? helpId + ' ' + errorId : helpId}
          type="number"
          step="any"
          min="0"
          max={max}
          placeholder="—"
          inputMode="decimal"
          className="measure-input"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium pointer-events-none">
          cm
        </span>
      </div>
      {Number.isFinite(previous) && (
        <p className="text-xs text-gray-500">Anterior: {previous.toLocaleString('es')} cm</p>
      )}
      {error && <p id={errorId} role="alert" className="text-xs text-red-700">{error.message}</p>}
    </div>
  )
}

// ── Sección con título y punto de color ───────────────
function MeasureSection({ id, title, children, colorClass = 'bg-primary-500' }) {
  return (
    <section id={id} className="card scroll-mt-20 space-y-4">
      <h3 className="section-title flex items-center gap-2">
        <span className={clsx('w-3 h-3 rounded-full flex-shrink-0', colorClass)} />
        {title}
      </h3>
      <div className="grid grid-cols-2 tablet:grid-cols-3 gap-4">
        {children}
      </div>
    </section>
  )
}

export default function MeasuresPage() {
  const { id } = useParams()
  return <MeasureSession key={id} id={id} />
}

function MeasureSession({ id }) {
  const navigate = useNavigate()
  const qc       = useQueryClient()
  const { user } = useAuth()

  const { data: clientData } = useQuery(['client', id], () => clientService.getById(id))
  const { data: measData }   = useQuery(['measures-latest', id], () => measureService.getLastest(id))
  const latest = measData?.measure

  const { register, handleSubmit, watch, getValues, getFieldState, setValue, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { label: '', fitType: 'regular', fabricType: '', technicalNotes: '' },
  })

  const measurements = watch(measurementGroups)
  const captured = measurements.reduce((total, group) =>
    total + Object.values(group || {}).filter(Number.isFinite).length, 0)

  const previousValue = (group, field) => latest?.[group]?.[field] ??
    (group === 'arms' && ['largoBrazo', 'contornoBiceps'].includes(field) ? latest?.upper?.[field] : undefined)

  const copyPrevious = () => {
    for (const group of measurementGroups) {
      for (const field of Object.keys(getValues(group) || {})) {
        const name = group + '.' + field
        const value = previousValue(group, field)
        if (Number.isFinite(value) && !Number.isFinite(getValues(name)) && !getFieldState(name).isDirty) {
          setValue(name, value, { shouldDirty: true, shouldValidate: true })
        }
      }
    }
  }

  const { mutateAsync } = useMutation(
    (data) => measureService.create(id, data),
    {
      onSuccess: () => {
        qc.invalidateQueries(['measures', id])
        qc.invalidateQueries(['measures-latest', id])
        qc.invalidateQueries(['client', id])
      },
    }
  )

  const onSubmit = async (data) => {
    const clean = (obj) =>
      Object.fromEntries(
        Object.entries(obj || {}).filter(([, value]) => Number.isFinite(value))
      )
    const sections = Object.fromEntries(measurementGroups.map(group => [group, clean(data[group])]))
    if (Object.values(sections).every(group => Object.keys(group).length === 0)) {
      toast.error('Registra al menos una medida antes de guardar.')
      return
    }
    try {
      await mutateAsync({ ...data, ...sections })
      toast.success('Medidas guardadas correctamente')
      navigate(`/clients/${id}`)
    } catch (err) {
      toast.error(err.message || 'Error al guardar')
    }
  }

  const handlePDF = async () => {
    const formData = watch()
    if (clientData && formData) {
      try {
        const { generatePDF } = await import('../utils/pdfGenerator')
        generatePDF(clientData, formData, { name: user?.studioName || 'Atelier Elizabeth' })
        toast.success('PDF generado')
      } catch {
        toast.error('No se pudo generar la ficha PDF. Intenta de nuevo.')
      }
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="btn-ghost p-2">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-xl tablet:text-2xl font-bold text-gray-900">
              Medidas de {clientData?.name || '...'}
            </h1>
            <p className="text-gray-400 text-sm">Nueva sesión de medición{clientData?.group ? ' · ' + clientData.group : ''}</p>
          </div>
        </div>
        <button onClick={handlePDF} className="btn-secondary">
          <FileText className="w-5 h-5" />
          <span className="hidden tablet:inline">Ficha PDF</span>
        </button>
      </div>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="font-semibold text-gray-900">{captured} de 34 medidas registradas</p>
            {latest && (
              <button type="button" onClick={copyPrevious} className="btn-secondary">
                Copiar medidas anteriores a campos vacíos
              </button>
            )}
          </div>
          <progress className="measure-progress" value={captured} max={34} aria-label="Progreso de la sesión" />
          <nav aria-label="Secciones de la medición" className="measure-jumps">
            <a href="#upper">Delanteras</a>
            <a href="#arms">Brazos</a>
            <a href="#pants">Pantalón o falda</a>
            <a href="#lower">Traseras</a>
          </nav>
        </div>
        {/* Etiqueta de la sesión */}
        <div className="card">
          <label className="measure-label">Nombre de la sesión / prenda</label>
          <input
            {...register('label')}
            type="text"
            placeholder="Ej: Vestido de boda, Traje de gala..."
            className="input-field mt-1"
          />
        </div>

        {/* ── MEDIDAS DELANTERAS ── */}
        <MeasureSection id="upper" title="Medidas Delanteras" colorClass="bg-primary-500">
          {/* Contornos del torso */}
          <MeasureField register={register} name="upper.contornoCuello" previous={previousValue('upper', 'contornoCuello')} error={errors.upper?.contornoCuello}     label="Contorno de cuello"      description="Circunferencia del cuello" />
          <MeasureField register={register} name="upper.contornoSobreBusto" previous={previousValue('upper', 'contornoSobreBusto')} error={errors.upper?.contornoSobreBusto} label="Contorno sobre busto"    description="Por encima del pecho" />
          <MeasureField register={register} name="upper.contornoBusto" previous={previousValue('upper', 'contornoBusto')} error={errors.upper?.contornoBusto}      label="Contorno de busto"       description="Medida más amplia del pecho" />
          <MeasureField register={register} name="upper.contornoBajoBusto" previous={previousValue('upper', 'contornoBajoBusto')} error={errors.upper?.contornoBajoBusto}  label="Contorno de bajo busto"  description="Justo debajo del busto" />
          <MeasureField register={register} name="upper.contornoCintura" previous={previousValue('upper', 'contornoCintura')} error={errors.upper?.contornoCintura}    label="Contorno de cintura"     description="Parte más estrecha del torso" />
          <MeasureField register={register} name="upper.contornoCadera" previous={previousValue('upper', 'contornoCadera')} error={errors.upper?.contornoCadera}     label="Contorno de cadera"      description="Parte más amplia de la cadera" />
          {/* Anchos y alturas */}
          <MeasureField register={register} name="upper.hombros" previous={previousValue('upper', 'hombros')} error={errors.upper?.hombros}            label="Hombros"                 description="De hombro a hombro por la espalda" />
          <MeasureField register={register} name="upper.anchoHombro" previous={previousValue('upper', 'anchoHombro')} error={errors.upper?.anchoHombro}        label="Ancho de hombro"         description="De punta a punta de hombro" />
          <MeasureField register={register} name="upper.caidaHombro" previous={previousValue('upper', 'caidaHombro')} error={errors.upper?.caidaHombro}        label="Caída de hombro"         description="Diferencia de nivel entre hombros" />
          <MeasureField register={register} name="upper.anchoBusto" previous={previousValue('upper', 'anchoBusto')} error={errors.upper?.anchoBusto}         label="Ancho de busto"          description="Ancho del pecho de costado a costado" />
          <MeasureField register={register} name="upper.alturaBusto" previous={previousValue('upper', 'alturaBusto')} error={errors.upper?.alturaBusto}        label="Altura de busto"         description="De hombro al punto más alto del busto" />
          <MeasureField register={register} name="upper.alturaCapdera" previous={previousValue('upper', 'alturaCapdera')} error={errors.upper?.alturaCapdera}      label="Altura de cadera"        description="De cintura a la parte más ancha de la cadera" />
          {/* Largos del torso */}
          <MeasureField register={register} name="upper.largoTalle" previous={previousValue('upper', 'largoTalle')} error={errors.upper?.largoTalle}         label="Largo de talle"          description="De hombro a cintura por delante" />
          <MeasureField register={register} name="upper.largoTalleCentro" previous={previousValue('upper', 'largoTalleCentro')} error={errors.upper?.largoTalleCentro}   label="Largo de talle centro"   description="De cuello al centro de cintura" />
        </MeasureSection>

        {/* ── MEDIDAS DE BRAZO ── */}
        <MeasureSection id="arms" title="Medidas de Brazo" colorClass="bg-blue-500">
          <MeasureField register={register} name="arms.largoBrazo" previous={previousValue('arms', 'largoBrazo')} error={errors.arms?.largoBrazo}         label="Largo de brazo"          description="Del hombro a la muñeca" />
          <MeasureField register={register} name="arms.contornoBiceps" previous={previousValue('arms', 'contornoBiceps')} error={errors.arms?.contornoBiceps}     label="Contorno de bíceps"      description="Circunferencia del bíceps" />
          <MeasureField register={register} name="arms.bajoElBrazo" previous={previousValue('arms', 'bajoElBrazo')} error={errors.arms?.bajoElBrazo}        label="Bajo el brazo"           description="Medida bajo la axila" />
          <MeasureField register={register} name="arms.contornoCodo" previous={previousValue('arms', 'contornoCodo')} error={errors.arms?.contornoCodo}       label="Contorno de codo"        description="Circunferencia del codo" />
          <MeasureField register={register} name="arms.contornoMuneca" previous={previousValue('arms', 'contornoMuneca')} error={errors.arms?.contornoMuneca}     label="Contorno de muñeca"     description="Circunferencia de la muñeca" />
          <MeasureField register={register} name="arms.contornoPuno" previous={previousValue('arms', 'contornoPuno')} error={errors.arms?.contornoPuno}       label="Contorno de puño"       description="Circunferencia del puño" />
        </MeasureSection>

        {/* ── MEDIDAS DE PANTALÓN O FALDA ── */}
        <MeasureSection id="pants" title="Medidas de Pantalón o Falda" colorClass="bg-green-500">
          <MeasureField register={register} name="pants.contornoCintura" previous={previousValue('pants', 'contornoCintura')} error={errors.pants?.contornoCintura}   label="Contorno de cintura"     description="Circunferencia de la cintura" />
          <MeasureField register={register} name="pants.alturaCadera" previous={previousValue('pants', 'alturaCadera')} error={errors.pants?.alturaCadera}      label="Altura de cadera"        description="De cintura a cadera" />
          <MeasureField register={register} name="pants.contornoCadera" previous={previousValue('pants', 'contornoCadera')} error={errors.pants?.contornoCadera}    label="Contorno de cadera"      description="Circunferencia de la cadera" />
          <MeasureField register={register} name="pants.alturaAsiento" previous={previousValue('pants', 'alturaAsiento')} error={errors.pants?.alturaAsiento}     label="Altura de asiento"       description="Altura del asiento" />
          <MeasureField register={register} name="pants.largoPantalon" previous={previousValue('pants', 'largoPantalon')} error={errors.pants?.largoPantalon}     label="Largo de pantalón"       description="Largo total del pantalón" />
          <MeasureField register={register} name="pants.largoFalda" previous={previousValue('pants', 'largoFalda')} error={errors.pants?.largoFalda}        label="Largo de falda"          description="Largo total de la falda" />
        </MeasureSection>

        {/* ── MEDIDAS TRASERAS ── */}
        <MeasureSection id="lower" title="Medidas Traseras" colorClass="bg-accent-500">
          <MeasureField register={register} name="lower.largoTalleTrasero" previous={previousValue('lower', 'largoTalleTrasero')} error={errors.lower?.largoTalleTrasero}     label="Largo de talle trasero"    description="De hombro a cintura por la espalda" />
          <MeasureField register={register} name="lower.anchoHombrosTrasero" previous={previousValue('lower', 'anchoHombrosTrasero')} error={errors.lower?.anchoHombrosTrasero}   label="Ancho de hombros trasero"  description="De hombro a hombro por la espalda" />
          <MeasureField register={register} name="lower.largoCentroTrasero" previous={previousValue('lower', 'largoCentroTrasero')} error={errors.lower?.largoCentroTrasero}    label="Largo centro trasero"      description="Del cuello al centro de la cintura por espalda" />
          <MeasureField register={register} name="lower.reboqueCuelloTrasero" previous={previousValue('lower', 'reboqueCuelloTrasero')} error={errors.lower?.reboqueCuelloTrasero}  label="Reboque de cuello" description="Reboque del cuello en la espalda" />
          <MeasureField register={register} name="lower.largoCaidaTrasero" previous={previousValue('lower', 'largoCaidaTrasero')} error={errors.lower?.largoCaidaTrasero}     label="Largo caída trasero"       description="Caída de la espalda" />
          <MeasureField register={register} name="lower.anchoToraxTrasero" previous={previousValue('lower', 'anchoToraxTrasero')} error={errors.lower?.anchoToraxTrasero}     label="Ancho tórax trasero"       description="Ancho del tórax por la espalda" />
          <MeasureField register={register} name="lower.anchoOmoplatosTrasero" previous={previousValue('lower', 'anchoOmoplatosTrasero')} error={errors.lower?.anchoOmoplatosTrasero} label="Ancho omóplatos trasero"   description="Ancho de los omóplatos" />
          <MeasureField register={register} name="lower.anchoCinturaTrasero" previous={previousValue('lower', 'anchoCinturaTrasero')} error={errors.lower?.anchoCinturaTrasero}   label="Ancho de cintura trasero"  description="Ancho de la cintura por la espalda" />
        </MeasureSection>

        {/* ── DETALLES TÉCNICOS ── */}
        <div className="card space-y-4">
          <h3 className="section-title">Detalles técnicos</h3>

          <div>
            <label className="measure-label mb-2 block">Tipo de ajuste</label>
            <div className="grid grid-cols-3 gap-3">
              {['ceñido', 'regular', 'holgado'].map((fit) => {
                const current = watch('fitType')
                return (
                  <label
                    key={fit}
                    className={clsx(
                      'flex flex-col items-center gap-1 p-3 rounded-xl border-2 cursor-pointer transition-all min-h-[touch]',
                      current === fit
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-200 hover:border-gray-300'
                    )}
                  >
                    <input {...register('fitType')} type="radio" value={fit} className="sr-only" />
                    <span className="text-xl">
                      {fit === 'ceñido' ? '✦' : fit === 'regular' ? '◆' : '◇'}
                    </span>
                    <span className="text-sm font-medium capitalize">{fit}</span>
                  </label>
                )
              })}
            </div>
          </div>

          <div>
            <label className="measure-label">Tipo de tela</label>
            <input
              {...register('fabricType')}
              type="text"
              placeholder="Ej: Seda, Algodón, Encaje..."
              className="input-field mt-1"
            />
          </div>

          <div>
            <label className="measure-label">Notas técnicas</label>
            <textarea
              {...register('technicalNotes')}
              rows={4}
              placeholder="Observaciones especiales, detalles del diseño, ajustes necesarios..."
              className="input-field resize-none mt-1"
            />
          </div>
        </div>

        {/* Botones */}
        <div className="flex gap-3">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1">
            Cancelar
          </button>
          <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
            {isSubmitting
              ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : <><Save className="w-5 h-5" /> Guardar medidas</>
            }
          </button>
        </div>
      </form>
    </div>
  )
}
