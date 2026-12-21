import { useCallback, useEffect, useState } from 'react';
import {
  AppSettings,
  AppState,
  DistanceUnit,
  GeneralGoals,
  LiftCategory,
  LiftGoal,
  ManualPR,
  RunEntry,
  ToastMessage,
  WeightUnit,
  WorkoutEntry,
} from '../types';
import { createEmptyState, createSeedState } from '../data/seedData';
import {
  calculateBestEst1RMKg,
  calculateTopSet,
  calculateTotalVolumeKg,
  computeExercisePRs,
  formatWeight,
  makeId,
  normalizeExerciseKey,
} from '../utils/calculations';

const STORAGE_KEY = 'arete_iron_tracker_v1';

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.workouts) || !Array.isArray(parsed.runs)) {
      return createSeedState();
    }
    return {
      workouts: parsed.workouts,
      runs: parsed.runs,
      bodyWeights: Array.isArray(parsed.bodyWeights) ? parsed.bodyWeights : [],
      manualPRs: Array.isArray(parsed.manualPRs) ? parsed.manualPRs : [],
      liftGoals: Array.isArray(parsed.liftGoals) ? parsed.liftGoals : [],
      generalGoals: parsed.generalGoals ?? {},
      settings: {
        weightUnit: parsed.settings?.weightUnit ?? 'kg',
        distanceUnit: parsed.settings?.distanceUnit ?? 'km',
        autoScaleWeightByReps: parsed.settings?.autoScaleWeightByReps ?? true,
        sampleDataLoaded: parsed.settings?.sampleDataLoaded ?? false,
      },
    };
  } catch {
    return createSeedState();
  }
}

export function useAppState() {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((title: string, description?: string, variant: ToastMessage['variant'] = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, title, description, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const setBodyWeight = useCallback(
    (date: string, weightKg: number, note?: string) => {
      if (weightKg <= 0) return;
      setState((prev) => {
        const filtered = prev.bodyWeights.filter((bw) => bw.date !== date);
        const nextWeights = [...filtered, { date, weightKg, note, updatedAt: Date.now() }].sort((a, b) =>
          a.date.localeCompare(b.date)
        );
        // Also refresh bodyWeightKgAtLog for workouts on that exact day so %BW stays live everywhere
        const nextWorkouts = prev.workouts.map((w) =>
          w.date === date ? { ...w, bodyWeightKgAtLog: weightKg } : w
        );
        return {
          ...prev,
          bodyWeights: nextWeights,
          workouts: nextWorkouts,
        };
      });
      pushToast('Body weight saved', `${formatWeight(weightKg, state.settings.weightUnit)} logged for ${date}`, 'info');
    },
    [pushToast, state.settings.weightUnit]
  );

  const deleteBodyWeight = useCallback(
    (date: string) => {
      setState((prev) => ({
        ...prev,
        bodyWeights: prev.bodyWeights.filter((bw) => bw.date !== date),
      }));
      pushToast('Weigh-in removed', date, 'info');
    },
    [pushToast]
  );

  const addWorkout = useCallback(
    (entry: Omit<WorkoutEntry, 'id' | 'createdAt' | 'totalVolumeKg' | 'topWeightKg' | 'est1RMKg'>) => {
      const top = calculateTopSet(entry.sets);
      const totalVolumeKg = calculateTotalVolumeKg(entry.sets);
      const est1RMKg = calculateBestEst1RMKg(entry.sets);
      const newEntry: WorkoutEntry = {
        ...entry,
        id: makeId('w'),
        totalVolumeKg,
        topWeightKg: top.weightKg,
        est1RMKg,
        createdAt: Date.now(),
      };

      const prevPRs = computeExercisePRs(state.workouts, state.bodyWeights, undefined, state.manualPRs);
      const key = normalizeExerciseKey(entry.exerciseName);
      const existingPR = prevPRs.find((p) => p.exerciseKey === key);
      const isWeightPR = !existingPR || top.weightKg > existingPR.heaviestWeightKg;
      const is1RMPR = existingPR && est1RMKg > existingPR.bestEst1RMKg;

      setState((prev) => ({
        ...prev,
        workouts: [newEntry, ...prev.workouts],
      }));

      if (isWeightPR && existingPR) {
        pushToast(
          `NEW PR — ${entry.exerciseName}`,
          `${formatWeight(top.weightKg, state.settings.weightUnit)} × ${top.reps} pinned to the top of your list!`,
          'pr'
        );
      } else if (is1RMPR) {
        pushToast(
          `EST. 1RM PR — ${entry.exerciseName}`,
          `New estimated max: ${formatWeight(est1RMKg, state.settings.weightUnit)}`,
          'pr'
        );
      } else {
        pushToast(
          `${entry.exerciseName} logged`,
          `${entry.sets.length} sets · ${formatWeight(totalVolumeKg, state.settings.weightUnit)} total volume`,
          'success'
        );
      }
      return newEntry;
    },
    [pushToast, state.bodyWeights, state.manualPRs, state.settings.weightUnit, state.workouts]
  );

  const setManualPR = useCallback(
    (input: {
      exerciseName: string;
      category: LiftCategory;
      weightKg: number;
      reps: number;
      date: string;
    }) => {
      const cleanName = input.exerciseName.trim();
      if (!cleanName || input.weightKg <= 0) return;
      const key = normalizeExerciseKey(cleanName);
      setState((prev) => {
        const filtered = prev.manualPRs.filter((m) => m.exerciseKey !== key);
        const entry: ManualPR = {
          id: makeId('pr'),
          exerciseKey: key,
          exerciseName: cleanName,
          category: input.category,
          weightKg: input.weightKg,
          reps: Math.max(1, input.reps),
          date: input.date,
          createdAt: Date.now(),
        };
        return {
          ...prev,
          manualPRs: [entry, ...filtered],
        };
      });
      pushToast(
        `PR Saved — ${cleanName}`,
        `${formatWeight(input.weightKg, state.settings.weightUnit)} × ${Math.max(1, input.reps)} pinned on top`,
        'pr'
      );
    },
    [pushToast, state.settings.weightUnit]
  );

  const saveLiftGoal = useCallback(
    (input: {
      exerciseName: string;
      category: LiftCategory;
      targetWeightKg: number;
      targetReps: number;
      targetDate?: string;
      note?: string;
    }) => {
      const cleanName = input.exerciseName.trim();
      if (!cleanName || input.targetWeightKg <= 0) return;
      const key = normalizeExerciseKey(cleanName);
      setState((prev) => {
        const filtered = prev.liftGoals.filter((g) => g.exerciseKey !== key);
        const goal: LiftGoal = {
          id: makeId('goal'),
          exerciseKey: key,
          exerciseName: cleanName,
          category: input.category,
          targetWeightKg: input.targetWeightKg,
          targetReps: Math.max(1, input.targetReps),
          targetDate: input.targetDate || undefined,
          note: input.note?.trim() || undefined,
          createdAt: Date.now(),
        };
        return {
          ...prev,
          liftGoals: [goal, ...filtered],
        };
      });
      pushToast(
        `Goal Set — ${cleanName}`,
        `Target: ${formatWeight(input.targetWeightKg, state.settings.weightUnit)} × ${Math.max(1, input.targetReps)}`,
        'success'
      );
    },
    [pushToast, state.settings.weightUnit]
  );

  const deleteLiftGoal = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        liftGoals: prev.liftGoals.filter((g) => g.id !== id),
      }));
      pushToast('Goal removed', undefined, 'info');
    },
    [pushToast]
  );

  const updateGeneralGoals = useCallback(
    (patch: GeneralGoals) => {
      setState((prev) => ({
        ...prev,
        generalGoals: {
          ...prev.generalGoals,
          ...patch,
        },
      }));
      pushToast('Body & Run goals updated', 'Progress bars refreshed on dashboard', 'success');
    },
    [pushToast]
  );

  const deleteWorkout = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        workouts: prev.workouts.filter((w) => w.id !== id),
      }));
      pushToast('Workout entry deleted', undefined, 'info');
    },
    [pushToast]
  );

  const addRun = useCallback(
    (entry: Omit<RunEntry, 'id' | 'createdAt'>) => {
      const newRun: RunEntry = {
        ...entry,
        id: makeId('r'),
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        runs: [newRun, ...prev.runs],
      }));
      const typeLabel = entry.type.charAt(0).toUpperCase() + entry.type.slice(1);
      pushToast(`${typeLabel} Run logged`, 'Added to your running history till now', 'success');
      return newRun;
    },
    [pushToast]
  );

  const deleteRun = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        runs: prev.runs.filter((r) => r.id !== id),
      }));
      pushToast('Run entry deleted', undefined, 'info');
    },
    [pushToast]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const toggleWeightUnit = useCallback((unit?: WeightUnit) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        weightUnit: unit ?? (prev.settings.weightUnit === 'kg' ? 'lb' : 'kg'),
      },
    }));
  }, []);

  const toggleDistanceUnit = useCallback((unit?: DistanceUnit) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        distanceUnit: unit ?? (prev.settings.distanceUnit === 'km' ? 'mi' : 'km'),
      },
    }));
  }, []);

  const loadSampleData = useCallback(() => {
    setState(createSeedState());
    pushToast('Sample athlete data loaded', 'Explore PRs, %BW ratios, and all 4 run types', 'info');
  }, [pushToast]);

  const clearAllData = useCallback(() => {
    setState(createEmptyState());
    pushToast('All logs cleared', 'Ready for a fresh start — log your weight & lifts today', 'info');
  }, [pushToast]);

  const importData = useCallback(
    (rawJson: string): boolean => {
      try {
        const parsed = JSON.parse(rawJson) as AppState;
        if (!parsed || !Array.isArray(parsed.workouts) || !Array.isArray(parsed.runs)) {
          throw new Error('Invalid format');
        }
        setState({
          workouts: parsed.workouts,
          runs: parsed.runs,
          bodyWeights: Array.isArray(parsed.bodyWeights) ? parsed.bodyWeights : [],
          manualPRs: Array.isArray(parsed.manualPRs) ? parsed.manualPRs : [],
          liftGoals: Array.isArray(parsed.liftGoals) ? parsed.liftGoals : [],
          generalGoals: parsed.generalGoals ?? {},
          settings: {
            weightUnit: parsed.settings?.weightUnit ?? 'kg',
            distanceUnit: parsed.settings?.distanceUnit ?? 'km',
            autoScaleWeightByReps: parsed.settings?.autoScaleWeightByReps ?? true,
            sampleDataLoaded: false,
          },
        });
        pushToast('Backup restored', `${parsed.workouts.length} lifts & ${parsed.runs.length} runs imported`, 'success');
        return true;
      } catch {
        pushToast('Import failed', 'Please provide a valid ARETE JSON backup file', 'info');
        return false;
      }
    },
    [pushToast]
  );

  return {
    state,
    toasts,
    dismissToast,
    setBodyWeight,
    deleteBodyWeight,
    addWorkout,
    deleteWorkout,
    setManualPR,
    saveLiftGoal,
    deleteLiftGoal,
    updateGeneralGoals,
    addRun,
    deleteRun,
    updateSettings,
    toggleWeightUnit,
    toggleDistanceUnit,
    loadSampleData,
    clearAllData,
    importData,
  };
}
