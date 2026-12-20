<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { getApps, initializeApp } from 'firebase/app'
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth, firebaseConfig } from '@/firebase'
import planner from './ruzafa/shift-planner.html?raw'

const shiftAppName = 'ruzafa-shift-access'
const shiftApp = getApps().find(app => app.name === shiftAppName) || initializeApp(firebaseConfig, shiftAppName)
const shiftAuth = getAuth(shiftApp)
const keikEmail = "keik-turnos-1b88c7f233@turnos.invalid"

const frame = ref(null)
const status = ref('Cargando turnos…')
const ready = ref(false)
const isKeik = ref(false)
const username = ref('')
const password = ref('')
const signingIn = ref(false)
const loginError = ref('')
let account = null
let primaryUser
let shiftUser
let authLoaded = false
const dirty = ref(false)
const importing = ref(false)
const darkTheme = ref(false)
let plan = null
let revision = 0
let pending = Promise.resolve()
let stopPrimaryAuth
let stopShiftAuth
let session = 0

async function request(method, body) {
  if (!account) throw new Error('Inicia sesión para acceder a los turnos.')
  const response = await fetch('/.netlify/functions/ruzafa-shifts', {
    method,
    headers: {
      Authorization: 'Bearer ' + await account.getIdToken(),
      'Content-Type': 'application/json'
    },
    body: body && JSON.stringify(body)
  })
  if (!response.ok) {
    const messages = {
      400: 'El archivo contiene turnos u horas que no son válidos.',
      401: 'Vuelve a iniciar sesión para acceder a los turnos.',
      403: 'Esta cuenta no tiene acceso al gestor de turnos.',
      409: 'Hay cambios de otro dispositivo. Descarga una copia antes de recargar.',
      413: 'El archivo de turnos supera el tamaño admitido.'
    }
    throw new Error(messages[response.status] || 'No se pudo conectar con el guardado de turnos.')
  }
  return response.json()
}

function save(nextPlan, { keepDraft = true } = {}) {
  const currentSession = session
  if (keepDraft) {
    plan = nextPlan
    dirty.value = true
  }
  const operation = pending.catch(() => {}).then(async () => {
    if (session !== currentSession) throw new Error('La sesión ha cambiado.')
    const result = await request('PUT', { revision, plan: nextPlan })
    if (session !== currentSession) return
    revision = result.revision
    if (!keepDraft) plan = nextPlan
    if (plan === nextPlan) dirty.value = false
  })
  pending = operation
  return operation
}

function mountPlanner() {
  frame.value?.contentWindow?.attachShiftStorage(plan, save, dark => { darkTheme.value = dark })
}

function exportBackup() {
  if (!plan) return
  const url = URL.createObjectURL(new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'Turnos_Ruzafa.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function importBackup(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file || importing.value) return
  importing.value = true
  try {
    if (file.size > 500000) throw new Error('El archivo de turnos supera el tamaño admitido.')
    const backup = JSON.parse(await file.text())
    if (!Array.isArray(backup.contracts) || !backup.weeks || Array.isArray(backup.weeks) ||
        typeof backup.weeks !== 'object') throw new Error('Elige un archivo JSON exportado desde el gestor.')
    const defaultNames = ['Macarena', 'Ale', 'Lorena']
    const incomingNames = backup.names ?? defaultNames
    if (!Array.isArray(incomingNames) || incomingNames.length !== backup.contracts.length) {
      throw new Error('El archivo contiene un equipo que no es válido.')
    }
    const names = [...(plan?.names ?? (plan ? defaultNames : incomingNames))]
    const contracts = [...(plan?.contracts ?? (backup.contractsCorrected ? backup.contracts : [25, 20, 15]))]
    const positions = incomingNames.map((name, index) => {
      if (!plan || !backup.names) return index
      if (names[index] === name) return index
      const match = names.indexOf(name)
      if (match >= 0) return match
      names.push(name)
      contracts.push(backup.contracts[index])
      return names.length - 1
    })
    const imported = Object.create(null)
    let skipped = 0
    for (const [week, shifts] of Object.entries(backup.weeks)) {
      if (Object.hasOwn(plan?.weeks || {}, week)) {
        skipped++
        continue
      }
      imported[week] = Array.isArray(shifts) ? shifts.map(shift => {
        if (!shift) return shift
        const end = typeof shift.slot === 'string' && shift.slot.endsWith('-1') &&
          shift.end === '20:30' && !backup.closingShiftCorrected ? '20:45' : shift.end
        return { ...shift, person: positions[shift.person], end }
      }) : shifts
    }
    const next = {
      names,
      contracts,
      weeks: { ...imported, ...plan?.weeks },
      openDaysByWeek: {
        ...plan?.openDaysByWeek,
        ...Object.fromEntries(Object.keys(imported)
          .filter(week => Object.hasOwn(backup.openDaysByWeek || {}, week))
          .map(week => [week, backup.openDaysByWeek[week]]))
      },
      contractsCorrected: true,
      closingShiftCorrected: true
    }
    if (dirty.value) throw new Error('Guarda o descarga los cambios pendientes antes de importar.')
    await save(next, { keepDraft: false })
    mountPlanner()
    status.value = 'Copia importada.' + (skipped ? ' Semanas que ya estaban guardadas y se conservaron: ' + skipped + '.' : '')
  } catch (error) {
    status.value = error instanceof SyntaxError ? 'El archivo no contiene un JSON válido.' : error.message
  } finally {
    importing.value = false
  }
}

async function loadPlanner(user) {
  const currentSession = ++session
  account = user
  isKeik.value = Boolean(shiftUser)
  ready.value = false
  dirty.value = false
  plan = null
  status.value = user ? 'Cargando turnos…' : 'Inicia sesión para abrir tu cuadrante.'
  if (!user) return
  try {
    const result = await request('GET')
    if (session !== currentSession) return
    plan = result.plan
    revision = result.revision
    ready.value = true
    status.value = ''
  } catch (error) {
    if (session === currentSession) status.value = error.message
  }
}

function refreshAccount() {
  if (primaryUser === undefined || shiftUser === undefined) return
  const next = shiftUser || primaryUser
  if (!authLoaded || account?.uid !== next?.uid) loadPlanner(next)
  authLoaded = true
}

async function loginKeik() {
  loginError.value = ''
  if (username.value.trim().toLowerCase() !== 'keik') {
    loginError.value = 'Usuario o contraseña incorrectos.'
    return
  }
  signingIn.value = true
  try {
    await signInWithEmailAndPassword(shiftAuth, keikEmail, password.value)
  } catch (error) {
    loginError.value = error.code === 'auth/too-many-requests'
      ? 'Demasiados intentos. Prueba de nuevo en unos minutos.'
      : 'No se pudo iniciar sesión. Revisa el usuario y la contraseña.'
  } finally {
    password.value = ''
    signingIn.value = false
  }
}

onMounted(() => {
  stopPrimaryAuth = onAuthStateChanged(auth, user => { primaryUser = user; refreshAccount() })
  stopShiftAuth = onAuthStateChanged(shiftAuth, user => { shiftUser = user; refreshAccount() })
})
onUnmounted(() => { session++; stopPrimaryAuth?.(); stopShiftAuth?.() })
</script>

<template>
  <div class="shift-page" :class="{ dark: darkTheme }">
    <nav aria-label="Gestión de Ruzafa">
      <RouterLink v-if="!ready && !isKeik" :to="{ path: '/login', query: { redirect: '/ruzafa-impresora/turnos' } }">Acceso de administración</RouterLink>
      <button v-if="isKeik" type="button" @click="signOut(shiftAuth)">Cerrar sesión</button>
      <template v-if="ready">
        <label>Importar copia <input type="file" accept=".json,application/json" :disabled="importing" @change="importBackup"></label>
        <button type="button" @click="exportBackup">Descargar copia</button>
      </template>
    </nav>
    <p v-if="status" role="status">{{ status }}</p>
    <form v-if="!ready && !isKeik && status !== 'Cargando turnos…'" class="shift-login" @submit.prevent="loginKeik">
      <h1>Turnos semanales</h1>
      <label>Usuario <input v-model="username" autocomplete="username" required></label>
      <label>Contraseña <input v-model="password" type="password" autocomplete="current-password" required></label>
      <button type="submit" :disabled="signingIn">{{ signingIn ? 'Entrando…' : 'Entrar' }}</button>
      <span v-if="loginError" role="alert">{{ loginError }}</span>
    </form>
    <p v-if="dirty" role="status">Hay cambios pendientes de guardar.</p>
    <iframe v-if="ready" ref="frame" title="Gestor de turnos de Ruzafa" :srcdoc="planner" :inert="importing" @load="mountPlanner"></iframe>
  </div>
</template>

<style scoped>
.shift-page{min-height:100vh;background:#f6f3ed;color:#173c34}
nav{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 4vw;background:#e4efe5}
.shift-page.dark{background:#121c20;color:#e3f2ef;color-scheme:dark}
.dark nav{background:#243c40}
nav a,nav label,nav button{font:inherit;font-weight:650;color:inherit;padding:5px}
nav label,nav button{cursor:pointer}
nav input{max-width:210px}
p{padding:10px 4vw;margin:0}
iframe{display:block;width:100%;height:calc(100dvh - 60px);min-height:360px;border:0}
.shift-login{display:grid;gap:12px;max-width:380px;margin:20px auto;padding:24px;border:1px solid #cbd6cc;border-radius:14px}
.shift-login label{display:grid;gap:5px}
.shift-login input,.shift-login button{padding:10px;border:1px solid #aebfb7;border-radius:8px;font:inherit}
.shift-login button{color:#fff;background:#154f40;cursor:pointer}
</style>
