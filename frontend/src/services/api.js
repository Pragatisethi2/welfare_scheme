// src/services/api.js
import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000'; // Or your FastAPI backend URL

export const getCategories = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/categories`);
    console.log(response.data)
    return response.data;
  } catch (error) {
    console.error('Error fetching categories:', error);
    return [];
  }
};

export const getRecommendations = async (userData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/recommend`, {
      age: userData.age,
      gender: userData.gender,
      categories: userData.categories || [],
      description:userData.description
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching recommendations:', error);
    return { recommendations: "Unable to get recommendations at this time.", schemes: [] };
  }
};

export const getSchemeDetails = async (schemeId) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/scheme/${schemeId}`);
    console.log("SCHEME : ", response.data)
    return response.data;
  } catch (error) {
    console.error('Error fetching scheme details:', error);
    return null;
  }
};