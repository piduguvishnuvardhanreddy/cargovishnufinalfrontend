import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

const initialState = {
  trackingData: [],
  activeDeliveries: [],
  latestTracking: null,
  isLoading: false,
  isError: false,
  message: '',
};

// Get tracking by delivery
export const getTrackingByDelivery = createAsyncThunk(
  'tracking/getByDelivery',
  async (deliveryId, thunkAPI) => {
    try {
      const response = await api.get(`/tracking/delivery/${deliveryId}`);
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

// Get latest tracking
export const getLatestTracking = createAsyncThunk(
  'tracking/getLatest',
  async (deliveryId, thunkAPI) => {
    try {
      const response = await api.get(`/tracking/delivery/${deliveryId}/latest`);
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

// Get active deliveries tracking
export const getActiveDeliveriesTracking = createAsyncThunk(
  'tracking/getActive',
  async (_, thunkAPI) => {
    try {
      const response = await api.get('/tracking/active');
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

export const trackingSlice = createSlice({
  name: 'tracking',
  initialState,
  reducers: {
    reset: (state) => {
      state.isLoading = false;
      state.isError = false;
      state.message = '';
    },
    updateLocation: (state, action) => {
      // Update location from socket event
      const { deliveryId, location } = action.payload;
      const delivery = state.activeDeliveries.find(
        (d) => d.delivery._id === deliveryId
      );
      if (delivery) {
        delivery.latestTracking = {
          ...delivery.latestTracking,
          location: {
            coordinates: location,
          },
          timestamp: new Date(),
        };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getTrackingByDelivery.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getTrackingByDelivery.fulfilled, (state, action) => {
        state.isLoading = false;
        state.trackingData = action.payload;
      })
      .addCase(getTrackingByDelivery.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(getLatestTracking.fulfilled, (state, action) => {
        state.latestTracking = action.payload;
      })
      .addCase(getActiveDeliveriesTracking.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getActiveDeliveriesTracking.fulfilled, (state, action) => {
        state.isLoading = false;
        state.activeDeliveries = action.payload;
      })
      .addCase(getActiveDeliveriesTracking.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      });
  },
});

export const { reset, updateLocation } = trackingSlice.actions;
export default trackingSlice.reducer;
