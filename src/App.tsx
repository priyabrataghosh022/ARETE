import { useMemo, useState } from 'react';
import { AppTab, LiftCategory } from './types';
import { useAppState } from './hooks/useAppState';
import { computeExercisePRs, getBodyWeightForDate, localDateISO } from './utils/calculations';
import { QuoteBanner } from './components/QuoteBanner';
import { HeaderNav } from './components/HeaderNav';
import { OverviewView } from './components/OverviewView';
import { WorkoutsView } from './components/WorkoutsView';
import { RunsView } from './components/RunsView';
import { BodyweightView } from './components/BodyweightView';
import { WorkoutLogView } from './components/WorkoutLogView';
import { DataModal } from './components/DataModal';
import { GoalModalMode, GoalPRModal } from './components/GoalPRModal';
import { ToastContainer } from './components/Toast';

export default function App() {
  const {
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
  } = useAppState();

  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [workoutInitialSection, setWorkoutInitialSection] = useState<'both' | 'compound' | 'accessory'>('both');
  const [selectedDate, setSelectedDate] = useState<string>(() => localDateISO(0));
  const [dataModalOpen, setDataModalOpen] = useState(false);

  const [goalModalState, setGoalModalState] = useState<{
    open: boolean;
    mode: GoalModalMode;
    exerciseName?: string;
    category?: LiftCategory;
  }>({ open: false, mode: 'goal' });

  const openGoalModal = (mode: GoalModalMode, exerciseName?: string, category?: LiftCategory) => {
    setGoalModalState({ open: true, mode, exerciseName, category });
  };

  const currentBwInfo = useMemo(
    () => getBodyWeightForDate(state.bodyWeights, selectedDate),
    [state.bodyWeights, selectedDate]
  );

  const allPRs = useMemo(
    () => computeExercisePRs(state.workouts, state.bodyWeights, undefined, state.manualPRs),
    [state.workouts, state.bodyWeights, state.manualPRs]
  );

  const todayCount = useMemo(() => {
    const wCount = state.workouts.filter((w) => w.date === selectedDate).length;
    const rCount = state.runs.filter((r) => r.date === selectedDate).length;
    return wCount + rCount;
  }, [state.workouts, state.runs, selectedDate]);

  const handleNavigate = (tab: AppTab, section?: 'both' | 'compound' | 'accessory') => {
    if (section) {
      setWorkoutInitialSection(section);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="gym-backdrop flex min-h-screen flex-col text-slate-100">
      {/* Always-visible top motivational quote from historic figures */}
      <QuoteBanner selectedDate={selectedDate} />

      {/* Sticky navigation header */}
      <HeaderNav
        activeTab={activeTab}
        onSelectTab={(tab) => handleNavigate(tab)}
        selectedDate={selectedDate}
        onChangeDate={setSelectedDate}
        weightUnit={state.settings.weightUnit}
        distanceUnit={state.settings.distanceUnit}
        onToggleWeightUnit={() => toggleWeightUnit()}
        onToggleDistanceUnit={() => toggleDistanceUnit()}
        onOpenDataModal={() => setDataModalOpen(true)}
        todayCount={todayCount}
      />

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
        {activeTab === 'overview' && (
          <OverviewView
            selectedDate={selectedDate}
            workouts={state.workouts}
            runs={state.runs}
            bodyWeights={state.bodyWeights}
            manualPRs={state.manualPRs}
            liftGoals={state.liftGoals}
            generalGoals={state.generalGoals}
            currentBwInfo={currentBwInfo}
            weightUnit={state.settings.weightUnit}
            distanceUnit={state.settings.distanceUnit}
            onSaveBodyWeight={setBodyWeight}
            onDeleteGoal={deleteLiftGoal}
            onOpenGoalModal={openGoalModal}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'workouts' && (
          <WorkoutsView
            key={workoutInitialSection}
            selectedDate={selectedDate}
            workouts={state.workouts}
            bodyWeights={state.bodyWeights}
            manualPRs={state.manualPRs}
            liftGoals={state.liftGoals}
            currentBwInfo={currentBwInfo}
            weightUnit={state.settings.weightUnit}
            autoScaleWeightByReps={state.settings.autoScaleWeightByReps}
            onToggleAutoScale={(val) => updateSettings({ autoScaleWeightByReps: val })}
            onSaveBodyWeight={setBodyWeight}
            onLogWorkout={addWorkout}
            onDeleteWorkout={deleteWorkout}
            onOpenGoalModal={openGoalModal}
            initialSection={workoutInitialSection}
          />
        )}

        {activeTab === 'runs' && (
          <RunsView
            selectedDate={selectedDate}
            runs={state.runs}
            distanceUnit={state.settings.distanceUnit}
            onAddRun={addRun}
            onDeleteRun={deleteRun}
          />
        )}

        {activeTab === 'bodyweight' && (
          <BodyweightView
            selectedDate={selectedDate}
            bodyWeights={state.bodyWeights}
            workouts={state.workouts}
            manualPRs={state.manualPRs}
            currentBwInfo={currentBwInfo}
            weightUnit={state.settings.weightUnit}
            onSaveBodyWeight={setBodyWeight}
            onDeleteBodyWeight={deleteBodyWeight}
          />
        )}

        {activeTab === 'log' && (
          <WorkoutLogView
            workouts={state.workouts}
            runs={state.runs}
            bodyWeights={state.bodyWeights}
            manualPRs={state.manualPRs}
            weightUnit={state.settings.weightUnit}
            distanceUnit={state.settings.distanceUnit}
            onDeleteWorkout={deleteWorkout}
            onDeleteRun={deleteRun}
            onJumpToDate={(date) => {
              setSelectedDate(date);
              setActiveTab('workouts');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      {/* Subtle athletic footer */}
      <footer className="border-t border-blue-500/15 bg-[#050c18]/80 px-4 py-4 text-center text-[11px] text-slate-500">
        <span className="font-display text-sm font-bold tracking-widest text-sky-400/90">ARETE</span>
        <span className="mx-2 text-blue-500/40">•</span>
        <span>
          Compound &amp; Accessory Strength · Easy, Tempo, Interval &amp; Long Runs · Daily Body Weight &amp; PRs
        </span>
        {state.settings.sampleDataLoaded && (
          <>
            <span className="mx-2 text-blue-500/40">•</span>
            <button
              type="button"
              onClick={() => setDataModalOpen(true)}
              className="text-sky-400/80 underline-offset-2 hover:text-sky-300 hover:underline"
            >
              Sample data loaded (Reset / Backup)
            </button>
          </>
        )}
      </footer>

      <DataModal
        open={dataModalOpen}
        onClose={() => setDataModalOpen(false)}
        state={state}
        onImport={importData}
        onLoadSample={loadSampleData}
        onClearAll={clearAllData}
      />

      <GoalPRModal
        open={goalModalState.open}
        initialMode={goalModalState.mode}
        initialExerciseName={goalModalState.exerciseName}
        initialCategory={goalModalState.category}
        selectedDate={selectedDate}
        weightUnit={state.settings.weightUnit}
        distanceUnit={state.settings.distanceUnit}
        allPRs={allPRs}
        liftGoals={state.liftGoals}
        generalGoals={state.generalGoals}
        onClose={() => setGoalModalState((s) => ({ ...s, open: false }))}
        onSavePR={setManualPR}
        onSaveGoal={saveLiftGoal}
        onSaveGeneralGoals={updateGeneralGoals}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
