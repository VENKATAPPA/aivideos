import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "@/utils/api";

interface Movie {
  id:              string;
  title:           string;
  description:     string | null;
  genre:           string | null;
  language:        string;
  status:          string;
  thumbnailUrl:    string | null;
  durationSeconds: number | null;
  createdAt:       string;
}

interface MovieState {
  list:         Movie[];
  currentMovie: Movie | null;
  total:        number;
  loading:      boolean;
  error:        string | null;
}

const initialState: MovieState = {
  list:         [],
  currentMovie: null,
  total:        0,
  loading:      false,
  error:        null,
};

export const fetchMyMovies = createAsyncThunk("movies/fetchMy",
  async (params: { page?: number; pageSize?: number } = {}) => {
    const { data } = await api.get("/movies", { params });
    return data;
  }
);

export const fetchMovie = createAsyncThunk("movies/fetchOne",
  async (id: string) => {
    const { data } = await api.get(`/movies/${id}`);
    return data;
  }
);

export const createMovie = createAsyncThunk("movies/create",
  async (dto: { title: string; description?: string; genre?: string; language: string; toneStyle?: string; targetFormat?: string }, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/movies", dto);
      return data;
    } catch (e: any) {
      return rejectWithValue(e.response?.data?.error ?? "Failed to create movie");
    }
  }
);

export const generateScreenplay = createAsyncThunk("movies/screenplay",
  async ({ id, dto }: { id: string; dto: object }) => {
    const { data } = await api.post(`/movies/${id}/generate-screenplay`, dto);
    return data;
  }
);

export const generateStoryboard = createAsyncThunk("movies/storyboard",
  async (id: string) => {
    const { data } = await api.post(`/movies/${id}/generate-storyboard`);
    return data;
  }
);

export const startRender = createAsyncThunk("movies/render",
  async ({ id, dto }: { id: string; dto: object }) => {
    const { data } = await api.post(`/movies/${id}/render`, dto);
    return data;
  }
);

const movieSlice = createSlice({
  name: "movies",
  initialState,
  reducers: {
    setCurrentMovie: (state, action) => { state.currentMovie = action.payload; },
    updateMovieStatus: (state, action) => {
      const { id, status } = action.payload;
      const m = state.list.find(m => m.id === id);
      if (m) m.status = status;
      if (state.currentMovie?.id === id) state.currentMovie.status = status;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyMovies.pending,   (state) => { state.loading = true; })
      .addCase(fetchMyMovies.fulfilled, (state, action) => {
        state.loading = false;
        state.list    = action.payload.items;
        state.total   = action.payload.total;
      })
      .addCase(fetchMyMovies.rejected,  (state, action) => {
        state.loading = false;
        state.error   = action.error.message ?? null;
      })
      .addCase(fetchMovie.fulfilled,    (state, action) => { state.currentMovie = action.payload; })
      .addCase(createMovie.fulfilled,   (state, action) => {
        state.list.unshift(action.payload);
        state.currentMovie = action.payload;
      });
  },
});

export const { setCurrentMovie, updateMovieStatus } = movieSlice.actions;
export default movieSlice.reducer;
