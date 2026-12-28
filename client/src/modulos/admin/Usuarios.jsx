// Funciones del Excel: A13 Alta de usuarios, A14 Roles y permisos, A15 Restablecer contraseña, A16 Bloquear usuario
import { KeyRound, Lock, LockOpen, Plus } from 'lucide-react'
import { useState } from 'react'
import { Aviso, Badge, Boton, Campo, Encabezado, Tarjeta, claseInput } from '../../components/ui'
import { usuariosPlataforma as inicial } from '../../data/modulos'

const permisos = [
  ['Barberías y planes', 'Todo', 'Sin acceso', 'Sin acceso', 'Sin acceso'],
  ['Mensualidades', 'Todo', 'Solo lo suyo', 'Sin acceso', 'Sin acceso'],
  ['Agenda y citas', 'Sin acceso', 'Todo', 'Todo', 'Solo lo suyo'],
  ['Caja y ventas', 'Sin acceso', 'Todo', 'Todo', 'Sin acceso'],
  ['Comisiones', 'Sin acceso', 'Todo', 'Sin acceso', 'Solo lo suyo'],
]

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState(inicial)
  const [nuevo, setNuevo] = useState({ nombre: '', correo: '', rol: 'Dueño', barberia: 'Barbería Ejemplo 1' })
  const [aviso, setAviso] = useState('')

  function alta(e) {
    e.preventDefault()
    setUsuarios([...usuarios, { id: Date.now(), ...nuevo, activo: true }])
    setNuevo({ ...nuevo, nombre: '', correo: '' })
    setAviso('Usuario creado. Se le enviará un enlace para crear su contraseña.')
  }

  function alternarBloqueo(id) {
    setUsuarios(usuarios.map((u) => (u.id === id ? { ...u, activo: !u.activo } : u)))
  }

  function restablecer(u) {
    // Simulado: en el sistema real se envía un enlace de un solo uso al correo.
    setAviso(`Se envió un enlace para restablecer la contraseña a ${u.correo}. Tú nunca ves la contraseña.`)
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Usuarios y accesos" descripcion="Crea usuarios, revisa roles, restablece contraseñas y bloquea accesos." />

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Alta de usuario</h2>
        <form onSubmit={alta} className="grid gap-4 md:grid-cols-5 md:items-end">
          <Campo etiqueta="Nombre">
            <input required className={claseInput} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
          </Campo>
          <Campo etiqueta="Correo">
            <input type="email" required className={claseInput} value={nuevo.correo} onChange={(e) => setNuevo({ ...nuevo, correo: e.target.value })} />
          </Campo>
          <Campo etiqueta="Rol">
            <select className={claseInput} value={nuevo.rol} onChange={(e) => setNuevo({ ...nuevo, rol: e.target.value })}>
              <option>Dueño</option>
              <option>Recepción</option>
              <option>Barbero</option>
            </select>
          </Campo>
          <Campo etiqueta="Barbería">
            <select className={claseInput} value={nuevo.barberia} onChange={(e) => setNuevo({ ...nuevo, barberia: e.target.value })}>
              <option>Barbería Ejemplo 1</option>
              <option>Barbería Ejemplo 2</option>
              <option>Barbería Ejemplo 3</option>
            </select>
          </Campo>
          <Boton type="submit"><Plus size={16} /> Crear usuario</Boton>
        </form>
        <div className="mt-4"><Aviso>{aviso}</Aviso></div>
      </Tarjeta>

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Usuarios</h2>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="rounded-l-lg px-3 py-2">Nombre</th>
              <th className="px-3 py-2">Correo</th>
              <th className="px-3 py-2">Rol</th>
              <th className="px-3 py-2">Barbería</th>
              <th className="px-3 py-2">Estado</th>
              <th className="rounded-r-lg px-3 py-2 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {usuarios.map((u) => (
              <tr key={u.id}>
                <td className="px-3 py-3 font-medium text-slate-800">{u.nombre}</td>
                <td className="px-3 py-3 text-slate-600">{u.correo}</td>
                <td className="px-3 py-3">{u.rol}</td>
                <td className="px-3 py-3">{u.barberia}</td>
                <td className="px-3 py-3"><Badge tono={u.activo ? 'verde' : 'rojo'}>{u.activo ? 'Activo' : 'Bloqueado'}</Badge></td>
                <td className="px-3 py-3">
                  <div className="flex justify-end gap-2">
                    <Boton variante="secundario" onClick={() => restablecer(u)}><KeyRound size={15} /> Restablecer</Boton>
                    <Boton variante={u.activo ? 'peligro' : 'secundario'} onClick={() => alternarBloqueo(u.id)}>
                      {u.activo ? <><Lock size={15} /> Bloquear</> : <><LockOpen size={15} /> Desbloquear</>}
                    </Boton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Tarjeta>

      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Roles y permisos</h2>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="rounded-l-lg px-3 py-2">Módulo</th>
              <th className="px-3 py-2">Administrador</th>
              <th className="px-3 py-2">Dueño</th>
              <th className="px-3 py-2">Recepción</th>
              <th className="rounded-r-lg px-3 py-2">Barbero</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {permisos.map((fila) => (
              <tr key={fila[0]}>
                {fila.map((celda, i) => (
                  <td key={i} className={`px-3 py-2.5 ${i === 0 ? 'font-medium text-slate-800' : celda === 'Sin acceso' ? 'text-slate-400' : 'text-slate-700'}`}>{celda}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-slate-500">Propuesta inicial del Excel. Los encargados por sucursal se definen en Barbería.</p>
      </Tarjeta>
    </div>
  )
}
