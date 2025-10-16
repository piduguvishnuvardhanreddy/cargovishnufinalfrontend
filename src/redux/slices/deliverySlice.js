import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

const initialState = {
  deliveries: [],
  currentDelivery: null,
  stats: null,
  isLoading: false,
  isError: false,
  isSuccess: false,
  message: '',
};

// Create delivery
export const createDelivery = createAsyncThunk(
  'delivery/create',
  async (deliveryData, thunkAPI) => {
    try {
      const response = await api.post('/deliveries', deliveryData);
      return response.data;
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Get all deliveries
export const getDeliveries = createAsyncThunk(
  'delivery/getAll',
  async (_, thunkAPI) => {
    try {
      const response = await api.get('/deliveries');
      return response.data;
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Get delivery by ID
export const getDeliveryById = createAsyncThunk(
  'delivery/getById',
  async (id, thunkAPI) => {
    try {
      const response = await api.get(`/deliveries/${id}`);
      return response.data;
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Assign delivery
export const assignDelivery = createAsyncThunk(
  'delivery/assign',
  async ({ id, driverId, vehicleId }, thunkAPI) => {
    try {
      const response = await api.put(`/deliveries/${id}/assign`, {
        driverId,
        vehicleId,
      });
      return response.data;
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Update delivery status
export const updateDeliveryStatus = createAsyncThunk(
  'delivery/updateStatus',
  async ({ id, status }, thunkAPI) => {
    try {
      const response = await api.put(`/deliveries/${id}/status`, { status });
      return response.data;
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Get delivery stats
export const getDeliveryStats = createAsyncThunk(
  'delivery/getStats',
  async (_, thunkAPI) => {
    try {
      const response = await api.get('/deliveries/stats/overview');
      return response.data;
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const deliverySlice = createSlice({
  name: 'delivery',
  initialState,
  reducers: {
    reset: (state) => {
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.message = '';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createDelivery.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(createDelivery.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.deliveries.unshift(action.payload);
      })
      .addCase(createDelivery.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(getDeliveries.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getDeliveries.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.deliveries = action.payload;
      })
      .addCase(getDeliveries.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(getDeliveryById.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getDeliveryById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.currentDelivery = action.payload;
      })
      .addCase(getDeliveryById.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(assignDelivery.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        const index = state.deliveries.findIndex((d) => d._id === action.payload._id);
        if (index !== -1) {
          state.deliveries[index] = action.payload;
        }
      })
      .addCase(updateDeliveryStatus.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        const index = state.deliveries.findIndex((d) => d._id === action.payload._id);
        if (index !== -1) {
          state.deliveries[index] = action.payload;
        }
      })
      .addCase(getDeliveryStats.fulfilled, (state, action) => {
        state.stats = action.payload;
      });
  },
});

export const { reset } = deliverySlice.actions;
export default deliverySlice.reducer;
