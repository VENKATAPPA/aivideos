import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface RenderProgress {
  jobId:                    string;
  progressPercent:          number;
  currentStep:              string;
  estimatedSecondsRemaining: number;
}

interface RenderJob {
  jobId:     string;
  status:    "queued" | "running" | "completed" | "failed";
  progress:  number;
  step:      string;
  outputUrl: string | null;
  error:     string | null;
}

interface RenderState {
  jobs: Record<string, RenderJob>;
}

const initialState: RenderState = { jobs: {} };

const renderSlice = createSlice({
  name: "render",
  initialState,
  reducers: {
    initJob: (state, action: PayloadAction<{ jobId: string }>) => {
      state.jobs[action.payload.jobId] = {
        jobId:     action.payload.jobId,
        status:    "queued",
        progress:  0,
        step:      "Queued",
        outputUrl: null,
        error:     null,
      };
    },
    updateProgress: (state, action: PayloadAction<RenderProgress>) => {
      const { jobId, progressPercent, currentStep } = action.payload;
      if (state.jobs[jobId]) {
        state.jobs[jobId].status   = "running";
        state.jobs[jobId].progress = progressPercent;
        state.jobs[jobId].step     = currentStep;
      }
    },
    completeJob: (state, action: PayloadAction<{ jobId: string; outputUrl: string }>) => {
      const { jobId, outputUrl } = action.payload;
      if (state.jobs[jobId]) {
        state.jobs[jobId].status    = "completed";
        state.jobs[jobId].progress  = 100;
        state.jobs[jobId].outputUrl = outputUrl;
      }
    },
    failJob: (state, action: PayloadAction<{ jobId: string; error: string }>) => {
      const { jobId, error } = action.payload;
      if (state.jobs[jobId]) {
        state.jobs[jobId].status = "failed";
        state.jobs[jobId].error  = error;
      }
    },
  },
});

export const { initJob, updateProgress, completeJob, failJob } = renderSlice.actions;
export default renderSlice.reducer;
