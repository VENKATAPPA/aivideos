import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface UIState {
  sidebarOpen:    boolean;
  activeWorkflow: string | null;  // screenplay | storyboard | character | voice | render
  language:       string;
}

const initialState: UIState = {
  sidebarOpen:    true,
  activeWorkflow: null,
  language:       "en",
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    toggleSidebar: (state) => { state.sidebarOpen = !state.sidebarOpen; },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => { state.sidebarOpen = action.payload; },
    setActiveWorkflow: (state, action: PayloadAction<string | null>) => { state.activeWorkflow = action.payload; },
    setLanguage: (state, action: PayloadAction<string>) => { state.language = action.payload; },
  },
});

export const { toggleSidebar, setSidebarOpen, setActiveWorkflow, setLanguage } = uiSlice.actions;
export default uiSlice.reducer;
