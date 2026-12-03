// DATOS DE EJEMPLO — ver mocks/index.ts
export const streak = { days: 5, weeklyGoalHours: 5, doneHours: 3.5 } // TODO: conectar con racha y meta semanal

export const studyGroups = [
  { id: 'g1', name: 'Repaso de álgebra', members: ['Lucía Marín', 'Pablo Ruiz', 'Sara Gil', 'Iván Soto', 'Marta León'], online: 3, next: 'Hoy · 18:00' },
  { id: 'g2', name: 'Club de lectura', members: ['Nora Vidal', 'Hugo Prats', 'Eva Cano'], online: 1, next: 'Mañana · 17:30' },
  { id: 'g3', name: 'Preparación de exámenes', members: ['Aitor Mena', 'Julia Roca', 'Dani Ferrer', 'Ana Lara'], online: 0, next: 'Jueves · 19:00' },
] // TODO: conectar con grupos de estudio

export const achievements = [
  { id: 'a1', title: 'Primera semana', hint: '7 días seguidos' },
  { id: 'a2', title: 'Pregunta clave', hint: 'Tu duda ayudó a 5 personas' },
  { id: 'a3', title: 'Constancia', hint: '10 tareas a tiempo' },
] // TODO: conectar con insignias

export const hoursLast7Days = [
  { day: 'L', hours: 1.2 }, { day: 'M', hours: 0.8 }, { day: 'X', hours: 1.6 }, { day: 'J', hours: 0 },
  { day: 'V', hours: 1.1 }, { day: 'S', hours: 0.4 }, { day: 'D', hours: 0.9 },
] // TODO: conectar con horas de estudio
