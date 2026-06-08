import { http, HttpResponse } from 'msw';

// Persistent state for the session (WHOOP/OURA style)
let ritualState = {
  hasCheckedIn: false,
  metrics: {
    fatigue: 3,
    sleep: 3,
    soreness: 3,
    stress: 3,
    mood: 3,
  },
  scores: {
    readiness: 0,
    recovery: 0,
    strain: 0,
    sleep: 0,
  },
  // Simulated history for baseline calculations (Saw et al. 2016 protocol)
  history: [
    { fatigue: 2, sleep: 4, soreness: 2, stress: 2, mood: 4 },
    { fatigue: 3, sleep: 3, soreness: 3, stress: 3, mood: 3 },
    { fatigue: 2, sleep: 4, soreness: 2, stress: 1, mood: 5 },
    { fatigue: 4, sleep: 2, soreness: 4, stress: 4, mood: 2 },
    { fatigue: 3, sleep: 3, soreness: 2, stress: 2, mood: 4 },
    { fatigue: 2, sleep: 4, soreness: 1, stress: 1, mood: 5 },
  ],
  flags: [] as string[]
};

export const handlers = [
  http.get('/api/me/window', () => {
    return HttpResponse.json({
      window_id: '2026-03-27T20:00+09:00',
      anchor_at: '2026-03-27T20:00+09:00',
      window_start_at: '2026-03-27T08:00+09:00',
      window_end_at: '2026-03-28T08:00+09:00',
      is_active: true,
    });
  }),
  
  http.post('/api/me/checkin', async ({ request }) => {
    const payload = await request.json() as any;
    const ans = payload.answers || {};
    
    // Extract metrics from UI field names
    const current = {
      fatigue: ans.emotionalLoad || 3,
      sleep: ans.sleepQuality || 3,
      soreness: ans.bodySoreness || 3,
      stress: ans.stuntIntensity || 3, // Mapping stunt intensity to stress/strain for mock
      mood: ans.focusLevel || 3,
    };

    // Calculate Baseline Flags
    const metrics = ['fatigue', 'sleep', 'soreness', 'stress', 'mood'] as const;
    const flags: string[] = [];

    metrics.forEach(m => {
      const values = ritualState.history.map(h => h[m]);
      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      const val = current[m];
      if (val > mean + 0.8) flags.push(m);
    });

    ritualState.metrics = current;
    ritualState.flags = flags;

    // Advanced Non-Linear Scoring (Elite Protocol)
    const f_val = current.fatigue;
    const s_val = current.sleep;
    const ms_val = current.soreness;
    const st_val = current.stress;
    const md_val = current.mood;


    // Readiness: Neural and Metabolic convergence
    // Non-linear weighted sum to penalize outliers
    const rawReadiness = (
      (6 - f_val) * 0.15 + 
      (6 - s_val) * 0.25 + 
      (6 - ms_val) * 0.15 + 
      (6 - st_val) * 0.3 + 
      (6 - md_val) * 0.15
    ) / 5;

    // Apply sensitivity curve (Steeper drop for poor metrics)
    ritualState.scores.readiness = Math.round(Math.pow(rawReadiness, 1.2) * 100);
    
    // Recovery: Focus on Sleep Depth and Emotional Regulation
    ritualState.scores.recovery = Math.round((( (6-s_val) * 0.5 + (6-st_val) * 0.3 + (6-md_val) * 0.2 ) / 5) * 100);
    
    // Strain: Structural and Metabolic Load
    const rawStrain = (f_val * 0.3 + ms_val * 0.3 + st_val * 0.4) / 5;
    ritualState.scores.strain = Math.round(Math.pow(rawStrain, 0.8) * 100);
    
    // Sleep Efficiency
    ritualState.scores.sleep = Math.round(((6-s_val) / 5) * 100);

    ritualState.hasCheckedIn = true;
    
    return HttpResponse.json({
      success: true,
      window_id: payload.window_id,
      calculated_scores: ritualState.scores,
      flags: ritualState.flags
    });
  }),

  http.get('/api/me/today', () => {
    return HttpResponse.json({
      status: 'OK',
      has_checked_in: ritualState.hasCheckedIn,
      strain: ritualState.scores.strain,
      recovery: ritualState.scores.recovery,
      readiness: ritualState.scores.readiness,
      sleep: ritualState.scores.sleep,
      metrics: ritualState.metrics,
      timestamp: new RegExp('2026-03-27T20:00.*'),
    });
  }),

  http.get('/api/me/trends', () => {
    // Generate 14 days of history
    const timeline = Array.from({ length: 14 }).map((_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (13 - i));
      return {
        date: date.toISOString().split('T')[0],
        readiness: 60 + Math.floor(Math.random() * 30),
        strain: 40 + Math.floor(Math.random() * 40),
        recovery: 50 + Math.floor(Math.random() * 40),
        sleep: 70 + Math.floor(Math.random() * 20),
      };
    });
    return HttpResponse.json({
      timeline_list: timeline
    });
  }),

  http.post('/api/me/override', () => {
    return HttpResponse.json({
      success: true,
      strain: 15
    });
  })
];
