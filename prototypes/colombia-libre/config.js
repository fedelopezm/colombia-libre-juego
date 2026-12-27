// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Es divertido infiltrarse, pelear con poco y decidir a quién salvar en una misión corta?
// Date: 2026-12-27
window.CONFIG = {
  seed: 1,
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  // Movimiento (metros por segundo)
  vel_agachado: { value: 1.7, min: 0.5, max: 4, step: 0.1 },
  vel_andar: { value: 2.9, min: 1, max: 5, step: 0.1 },
  vel_correr: { value: 5.6, min: 3, max: 9, step: 0.1 },
  aceleracion: { value: 11, min: 3, max: 30, step: 0.5 },
  giro: { value: 11, min: 3, max: 25, step: 0.5 },
  cam_dist: { value: 6.2, min: 2, max: 12, step: 0.1 },
  cam_altura: { value: 0.42, min: 0, max: 1.2, step: 0.02 }, // inclinación desde arriba
  cam_sens: { value: 1, min: 0.2, max: 3, step: 0.1 },
  // Héroe
  vida: { value: 100, min: 40, max: 250, step: 5 },
  aliento: { value: 100, min: 40, max: 200, step: 5 },
  aliento_rec: { value: 30, min: 5, max: 80, step: 1 },
  costo_golpe: { value: 9, min: 0, max: 40, step: 1 },
  costo_esquiva: { value: 18, min: 0, max: 60, step: 1 },
  costo_correr: { value: 9, min: 0, max: 30, step: 1 },
  dano_lanza: { value: 15, min: 5, max: 60, step: 1 },
  alcance_lanza: { value: 2.35, min: 1, max: 4, step: 0.05 },
  dano_dardo: { value: 34, min: 5, max: 100, step: 1 },
  cura_hierba: { value: 45, min: 10, max: 100, step: 5 },
  esquiva_segura: { value: 0.32, min: 0.1, max: 0.6, step: 0.02 }, // segundos sin recibir daño
  esquiva_dist: { value: 1.7, min: 0.5, max: 5, step: 0.1 }, // metros al esquivar en una dirección
  esquiva_atras: { value: 0.8, min: 0.2, max: 4, step: 0.1 }, // metros si no mueves la palanca
  defensa_perfecta: { value: 0.22, min: 0.05, max: 0.6, step: 0.01 }, // segundos tras levantar la lanza
  defensa_costo: { value: 1.1, min: 0, max: 4, step: 0.1 }, // aliento por punto de daño parado
  combo_bono: { value: 0.07, min: 0, max: 0.3, step: 0.01 }, // daño extra por golpe seguido
  punteria: { value: 0.55, min: 0.1, max: 2, step: 0.05 }, // segundos hasta apuntar firme
  // Sigilo
  vista: { value: 11, min: 4, max: 20, step: 0.5 },
  vista_agachado: { value: 7.5, min: 3, max: 16, step: 0.5 },
  vista_angulo: { value: 36, min: 15, max: 80, step: 1 }, // grados a cada lado
  tiempo_sospecha: { value: 1.15, min: 0.3, max: 4, step: 0.05 },
  ruido_correr: { value: 6.5, min: 0, max: 15, step: 0.5 },
  tiempo_busca: { value: 7, min: 2, max: 20, step: 0.5 },
  // Enemigos
  vida_soldado: { value: 95, min: 10, max: 200, step: 5 },
  vida_ballestero: { value: 55, min: 10, max: 200, step: 5 },
  vida_perro: { value: 30, min: 10, max: 120, step: 5 },
  vida_piquero: { value: 70, min: 10, max: 200, step: 5 },
  vida_capitan: { value: 380, min: 80, max: 700, step: 10 },
  dano_espada: { value: 17, min: 2, max: 60, step: 1 },
  dano_virote: { value: 20, min: 2, max: 60, step: 1 },
  dano_perro: { value: 11, min: 2, max: 60, step: 1 },
  dano_pica: { value: 18, min: 2, max: 60, step: 1 },
  dano_capitan: { value: 19, min: 2, max: 70, step: 1 },
  aviso_espada: { value: 0.62, min: 0.2, max: 1.5, step: 0.02 }, // segundos de aviso antes del golpe
  aviso_ballesta: { value: 1.15, min: 0.3, max: 2.5, step: 0.05 },
  aviso_perro: { value: 0.45, min: 0.15, max: 1.2, step: 0.05 },
  aviso_capitan: { value: 0.58, min: 0.2, max: 1.5, step: 0.02 },
  furia_capitan: { value: 1.3, min: 1, max: 2, step: 0.05 },
  // Experiencia
  xp_nivel1: { value: 75, min: 20, max: 300, step: 5 },
  xp_nivel2: { value: 190, min: 50, max: 600, step: 5 },
  xp_nivel3: { value: 340, min: 100, max: 900, step: 5 },
  xp_nivel4: { value: 520, min: 150, max: 1200, step: 5 },
};
