import { configureStore } from '@reduxjs/toolkit';
import userReducer, { clearUserData } from './userSlice';
import { onSessionChange } from '../lib/session';

const store = configureStore({ reducer: { user: userReducer } });

// Never show one person's details to the next person who signs in here
onSessionChange(() => store.dispatch(clearUserData()));

// Earlier versions kept health details in the browser. Nothing reads them any more.
localStorage.removeItem('equilife_user_v1');

export default store;
