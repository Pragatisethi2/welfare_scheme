import os
import sqlite3
from typing import List, Optional, Union, Dict, Any
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from dotenv import load_dotenv
import google.generativeai as genai
from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langchain_community.vectorstores import FAISS
from langchain.prompts import PromptTemplate
import uvicorn
from fastapi.middleware.cors import CORSMiddleware
import json
import glob
import re
from functools import lru_cache
import requests

# Load environment variables
load_dotenv()
genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))

# Initialize FastAPI app
app = FastAPI(
    title="Government Schemes Recommendation API",
    description="Interactive chatbot API to recommend government schemes with personalized guidance",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models for API
class RecommendationRequest(BaseModel):
    age: Optional[int] = None
    gender: Optional[str] = None
    categories: Optional[List[str]] = None
    description: Optional[str] = None  # User's problem description

class SchemeMatchResponse(BaseModel):
    schemes: List[Dict[str, Any]]  # List of schemes with id, title, and match score

class ChatRequest(BaseModel):
    scheme_id: str
    user_message: str
    conversation_state: Optional[Dict[str, Any]] = None  # Track conversation progress
    language: str = "english"  # Default to English, can be "tamil"

class ChatResponse(BaseModel):
    message: str
    suggested_responses: List[str] = []
    next_step: Optional[str] = None
    conversation_state: Dict[str, Any]
    show_next_button: bool = False

class TranslationRequest(BaseModel):
    text: str
    source_language: str = "tamil"
    target_language: str = "english"

class TranslationResponse(BaseModel):
    translated_text: str
# Database connection helper
def get_db_connection():
    conn = sqlite3.connect('schemes_database.db')
    conn.row_factory = sqlite3.Row
    return conn

# Load all JSON files into memory
# Load all JSON files into memory
def load_scheme_details():
    scheme_details = {}
    json_files = glob.glob("scheme_data/*.json")
    
    print(f"Loading {len(json_files)} scheme JSON files...")
    
    if not json_files:
        print("WARNING: No JSON files found in scheme_data directory!")
        # Check if directory exists
        if not os.path.exists("scheme_data"):
            print("The scheme_data directory does not exist. Creating it...")
            os.makedirs("scheme_data", exist_ok=True)
    
    for file_path in json_files:
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                file_content = f.read()
                if not file_content.strip():
                    print(f"Warning: Empty file at {file_path}")
                    continue
                    
                data = json.loads(file_content)
                if isinstance(data, dict) and 'title' in data:
                    # Process the JSON data to ensure consistent structure
                    processed_data = process_scheme_json(data)
                    scheme_details[processed_data['title']] = processed_data
                    print(f"Loaded scheme: {processed_data['title']}")
                else:
                    print(f"Warning: JSON at {file_path} missing 'title' field")
        except json.JSONDecodeError as e:
            print(f"Error loading JSON from {file_path}: {e}")
        except Exception as e:
            print(f"Unexpected error processing {file_path}: {e}")
    
    if not scheme_details:
        print("WARNING: No valid scheme details loaded from JSON files!")
        # Add a sample scheme to prevent errors
        scheme_details["Sample Scheme"] = {
            "title": "Sample Scheme",
            "description": "This is a sample scheme for testing purposes.",
            "eligibility": ["Sample eligibility criterion"],
            "benefits": ["Sample benefit"],
            "documents_required": ["Sample document"],
            "application_process": ["Sample application step"],
            "faqs": []
        }
    
    return scheme_details

# Process and standardize JSON scheme data
def process_scheme_json(data):
    """Standardize the JSON scheme data structure"""
    processed = data.copy()
    
    # Ensure all standard fields exist
    standard_fields = [
        'title', 'description', 'eligibility', 'benefits', 
        'documents_required', 'application_process', 'faqs',
        'links', 'keywords', 'categories'
    ]
    
    for field in standard_fields:
        if field not in processed:
            if field in ['eligibility', 'benefits', 'documents_required', 'application_process', 'keywords', 'categories']:
                processed[field] = []
            elif field == 'faqs':
                processed[field] = []
            elif field == 'links':
                processed[field] = {}
            else:
                processed[field] = ""
    
    # Process links to extract application process if not already defined
    if 'links' in processed and 'application_process' in processed['links'] and not processed['application_process']:
        # Extract application process steps
        for link_item in processed['links']['application_process']:
            if 'context' in link_item and link_item['context']:
                # Simple parsing to extract steps
                context = link_item['context']
                steps = []
                
                # Look for "Step 1", "Step 2", etc. patterns
                step_matches = re.finditer(r'Step\s+\d+:\s+([^\n]+)', context)
                for match in step_matches:
                    steps.append(match.group(1).strip())
                
                if steps:
                    processed['application_process'] = steps
                    break
    
    # Process FAQs if they're in links but not in the main object
    if 'links' in processed and 'faqs' in processed['links'] and not processed['faqs']:
        faq_items = []
        
        for link_item in processed['links']['faqs']:
            if 'context' in link_item and link_item['context']:
                # Simple parsing to extract Q&A pairs
                context = link_item['context']
                qa_pairs = []
                
                # Try to identify Q&A patterns
                qa_matches = re.finditer(r'([^\n?]+\?)\s*([^\n?]+)(?=\n|$)', context)
                for match in qa_matches:
                    question = match.group(1).strip()
                    answer = match.group(2).strip()
                    qa_pairs.append({"question": question, "answer": answer})
                
                if qa_pairs:
                    faq_items = qa_pairs
                    break
        
        processed['faqs'] = faq_items
    
    # Process official links
    if 'links' in processed:
        official_links = []
        
        # Collect from various link categories
        for category in ['benefits', 'eligibility', 'application_process', 'documents_required']:
            if category in processed['links']:
                for link_item in processed['links'][category]:
                    if 'text' in link_item and 'url' in link_item:
                        official_links.append({
                            'title': link_item['text'],
                            'url': link_item['url']
                        })
        
        # Add in-text links
        if 'in_text_links' in processed['links']:
            for link_item in processed['links']['in_text_links']:
                if 'text' in link_item and 'url' in link_item:
                    official_links.append({
                        'title': link_item['text'],
                        'url': link_item['url']
                    })
        
        processed['official_links'] = official_links
    
    # Add keywords from categories
    if 'categories' in processed and isinstance(processed['categories'], list) and 'keywords' not in processed:
        processed['keywords'] = processed['categories'].copy()
    
    return processed

# Pre-loaded scheme details
SCHEME_DETAILS = load_scheme_details()

# Initialize models
@lru_cache(maxsize=1)
def get_embeddings_model():
    return GoogleGenerativeAIEmbeddings(model="models/embedding-001")

@lru_cache(maxsize=1)
def get_llm():
    return ChatGoogleGenerativeAI(model="gemini-1.5-flash", temperature=0.3)

# Create and get the database vector store
def get_db_vector_store():
    # Create embeddings from database if not exists
    if not os.path.exists("db_scheme_embeddings"):
        conn = get_db_connection()
        # Get all schemes with categories from database
        schemes = conn.execute("""
            SELECT s.id, s.title, s.description, 
                   GROUP_CONCAT(c.name, ', ') as categories
            FROM schemes s
            LEFT JOIN scheme_categories sc ON s.id = sc.scheme_id
            LEFT JOIN categories c ON sc.category_id = c.id
            GROUP BY s.id
        """).fetchall()
        conn.close()
        
        texts = []
        metadatas = []
        
        for scheme in schemes:
            title = scheme['title']
            description = scheme['description']
            categories = scheme['categories'].split(', ') if scheme['categories'] else []
            
            # Enrich with JSON data if available
            enriched_description = description
            enriched_categories = categories.copy()
            
            # Look for matching JSON data
            for json_title, json_data in SCHEME_DETAILS.items():
                # Check for title similarity
                if title.lower() in json_title.lower() or json_title.lower() in title.lower():
                    # Add keywords from JSON data to enrich the embeddings
                    if 'keywords' in json_data:
                        enriched_categories.extend(json_data['keywords'])
                    
                    # Add eligibility info to enrich embeddings
                    if 'eligibility' in json_data:
                        enriched_description += " " + " ".join(json_data['eligibility'])
                    
                    # Add benefits to enrich embeddings
                    if 'benefits' in json_data:
                        enriched_description += " " + " ".join(json_data['benefits'])
                    
                    break
            
            # Create rich text representation for embedding
            text = f"Title: {title}\nDescription: {enriched_description}\n"
            text += f"Categories: {', '.join(set(enriched_categories))}\n"
            
            texts.append(text)
            metadatas.append({
                "title": title, 
                "id": str(scheme['id'])
            })
        
        # Create embeddings using Google's model
        print(f"Creating embeddings for {len(texts)} schemes...")
        embeddings = get_embeddings_model()
        vector_store = FAISS.from_texts(texts, embedding=embeddings, metadatas=metadatas)
        vector_store.save_local("db_scheme_embeddings")
        print("Database embeddings created and saved successfully.")
        return vector_store
    
    print("Loading existing database embeddings...")
    return FAISS.load_local("db_scheme_embeddings", get_embeddings_model(), allow_dangerous_deserialization=True)

# Create and get the JSON vector store for personalization
def get_json_vector_store():
    embedding_path = "json_scheme_embeddings"
    
    # Check if embeddings exist at the expected path
    if not os.path.exists(os.path.join(embedding_path, "index.faiss")) or not os.path.exists(os.path.join(embedding_path, "index.pkl")):
        print(f"ERROR: Expected embedding files not found at {embedding_path}")
        # Return a simple fallback store
        embeddings = get_embeddings_model()
        return FAISS.from_texts(["Fallback"], embedding=embeddings, metadatas=[{"title": "Fallback"}])
         
    # Try to load existing embeddings
    try:
        print(f"Loading JSON embeddings from {embedding_path}...")
        embeddings_model = get_embeddings_model()
        return FAISS.load_local(embedding_path, embeddings_model, allow_dangerous_deserialization=True)
    except Exception as e:
        print(f"ERROR loading JSON embeddings: {e}")
        # Create a simple fallback
        embeddings = get_embeddings_model()
        return FAISS.from_texts(["Fallback"], embedding=embeddings, metadatas=[{"title": "Fallback"}])
def search_schemes(request: RecommendationRequest, top_k=5):
    vector_store = get_db_vector_store()
    
    # Build query based on what user provided
    query_parts = []
    if request.description:
        query_parts.append(request.description)
    if request.categories:
        query_parts.append("Categories: " + ", ".join(request.categories))
    if request.age:
        query_parts.append(f"Age: {request.age}")
    if request.gender:
        query_parts.append(f"Gender: {request.gender}")
    
    query = " ".join(query_parts)
    
    # Perform vector search
    results = vector_store.similarity_search_with_score(query, k=top_k*2)  # Get more results for filtering
    
    # Secondary filtering based on actually relevant data
    filtered_results = []
    for doc, score in results:
        if 'title' not in doc.metadata:
            continue  # Skip if metadata doesn't have title
            
        scheme_title = doc.metadata['title']
        scheme_id = doc.metadata['id']
        
        # Additional filtering based on JSON data if available
        scheme_data = SCHEME_DETAILS.get(scheme_title, {})
        
        # 1. Check age eligibility if provided
        if request.age and scheme_data:
            age_valid = True
            if 'eligibility' in scheme_data:
                eligibility_text = " ".join(scheme_data['eligibility']).lower()
                
                # Check for age ranges (18-30, above 60, etc.)
                age_ranges = re.findall(r'(\d+)\s*-\s*(\d+)', eligibility_text)
                for min_age, max_age in age_ranges:
                    if not (int(min_age) <= request.age <= int(max_age)):
                        age_valid = False
                        break
                
                # Check for threshold ages (above 60, below 18)
                if "above" in eligibility_text or "over" in eligibility_text:
                    threshold = re.search(r'(?:above|over)\s*(\d+)', eligibility_text)
                    if threshold and request.age < int(threshold.group(1)):
                        age_valid = False
                
                if "below" in eligibility_text or "under" in eligibility_text:
                    threshold = re.search(r'(?:below|under)\s*(\d+)', eligibility_text)
                    if threshold and request.age >= int(threshold.group(1)):
                        age_valid = False
            
            if not age_valid:
                continue
        
        # 2. Check gender relevance if provided
        if request.gender and scheme_data:
            gender_valid = True
            if 'eligibility' in scheme_data:
                eligibility_text = " ".join(scheme_data['eligibility']).lower()
                gender_terms = {
                    "female": ["women", "woman", "girl", "female", "mother", "maternity"],
                    "male": ["men", "man", "boy", "male", "father"]
                }
                
                # Check if scheme specifies gender and if it matches
                for gender, terms in gender_terms.items():
                    if any(term in eligibility_text for term in terms):
                        if gender not in request.gender.lower():
                            gender_valid = False
                            break
            
            if not gender_valid:
                continue
        
        # Add to filtered results with match score
        filtered_results.append({
            "id": scheme_id,
            "title": scheme_title,
            "match_score": float(1.0 - score)  # Convert distance to similarity score
        })
        
        if len(filtered_results) >= top_k:
            break
    
    # Sort by match score
    filtered_results.sort(key=lambda x: x["match_score"], reverse=True)
    return filtered_results[:top_k]

# Find scheme details by ID
def get_scheme_by_id(scheme_id):
    conn = get_db_connection()
    scheme = conn.execute("""
        SELECT s.id, s.title, s.description, 
               GROUP_CONCAT(c.name, ', ') as categories
        FROM schemes s
        LEFT JOIN scheme_categories sc ON s.id = sc.scheme_id
        LEFT JOIN categories c ON sc.category_id = c.id
        WHERE s.id = ?
        GROUP BY s.id
    """, (scheme_id,)).fetchone()
    conn.close()
    
    if not scheme:
        raise HTTPException(status_code=404, detail="Scheme not found")
    
    return {
        "id": str(scheme['id']),
        "title": scheme['title'],
        "description": scheme['description'],
        "categories": scheme['categories'].split(', ') if scheme['categories'] else []
    }

# Get full scheme details from JSON store
def get_scheme_details(scheme_title):
    # Directly return if exists
    if scheme_title in SCHEME_DETAILS:
        return SCHEME_DETAILS[scheme_title]
    
    # Otherwise find best match
    vector_store = get_json_vector_store()
    results = vector_store.similarity_search(f"Title: {scheme_title}", k=1)
    
    if results and 'title' in results[0].metadata:
        matched_title = results[0].metadata['title']
        return SCHEME_DETAILS.get(matched_title, {})
    
    return {}

def handle_chat_conversation(scheme_id, user_message, conversation_state=None):
    # Initialize conversation state if not provided or missing required keys
    if conversation_state is None:
        conversation_state = {}
    
    # Ensure all required keys exist in conversation_state
    default_state = {
        "current_stage": "introduction",
        "eligibility_checked": False,
        "eligibility_criteria": [],
        "eligibility_processed": False,  # Flag to track if eligibility criteria have been processed
        "current_eligibility_index": 0,
        "application_started": False,
        "application_steps": [],
        "application_processed": False,  # Flag to track if application steps have been processed
        "current_step_index": 0,
        "questions_answered": [],
        "benefits_explained": False,
        "benefits_processed": False,  # Flag to track if benefits have been processed
        "benefits_data": [],          # Store processed benefits data
        "faqs_offered": False,
        "faqs_processed": False,      # Flag to track if FAQs have been processed
        "faqs_data": [],              # Store processed FAQs data
        "documents_discussed": False,
        "documents_processed": False,  # Flag to track if documents have been processed
        "documents_data": [],         # Store processed documents data
        "official_links_shared": False
    }
    
    # Update conversation_state with any missing keys
    for key, value in default_state.items():
        if key not in conversation_state:
            conversation_state[key] = value
    
    # Get scheme details
    scheme = get_scheme_by_id(scheme_id)
    scheme_title = scheme["title"]
    scheme_details = get_scheme_details(scheme_title)
    
    print(f"Processing conversation for scheme: {scheme_title}")
    
    # Log available scheme details for debugging
    print(f"Available scheme details keys: {list(scheme_details.keys() if scheme_details else [])}")
    
    # Get LLM for conversation
    llm = get_llm()
    
    # Process eligibility criteria if not already done
    if not conversation_state["eligibility_processed"]:
        raw_eligibility = scheme_details.get("eligibility", [])
        processed_eligibility = []
        
        # Process eligibility criteria with LLM to make them clearer and more organized
        if raw_eligibility:
            prompt = PromptTemplate.from_template("""
            You are processing eligibility criteria for a government scheme. Review the following raw eligibility criteria:
            
            Scheme: {scheme_title}
            Raw Eligibility Criteria: {raw_eligibility}
            
            Process these into a clear, organized list that:
            1. Groups related criteria together
            2. Converts complex language into simpler, conversational questions
            3. Organizes criteria in a logical order (from basic to specific)
            4. Adds brief explanations where needed for clarity
            
            Return only a JSON array of structured eligibility criteria objects with:
            - question: The eligibility question in conversational format
            - explanation: Brief explanation of why this is required or what it means (optional)
            - related_documents: Any documents related to this criterion (optional)
            
            Example output format:
            [
              {
                "question": "Are you a resident of India?", 
                "explanation": "This scheme is only available to Indian residents",
                "related_documents": ["Residence proof"]
              },
              ...
            ]
            """)
            
            try:
                result = llm.invoke(prompt.format(
                    scheme_title=scheme_title,
                    raw_eligibility=json.dumps(raw_eligibility)
                ))
                
                # Extract JSON from response
                import re
                json_match = re.search(r'\[\s*\{.+\}\s*\]', result.content, re.DOTALL)
                if json_match:
                    try:
                        processed_eligibility = json.loads(json_match.group(0))
                    except json.JSONDecodeError:
                        # Fallback if JSON parsing fails
                        processed_eligibility = [{"question": item} for item in raw_eligibility]
                else:
                    # Fallback if regex fails
                    processed_eligibility = [{"question": item} for item in raw_eligibility]
            except Exception as e:
                print(f"Error processing eligibility criteria: {e}")
                processed_eligibility = [{"question": item} for item in raw_eligibility]
        
        # If no eligibility criteria or processing failed, create generic ones
        if not processed_eligibility:
            processed_eligibility = [
                {"question": "Are you a resident of India?", "explanation": "This scheme is available to Indian residents"},
                {"question": "Do you have a valid ID proof?", "explanation": "Required for verification", "related_documents": ["Aadhaar Card", "Voter ID", "PAN Card"]},
                {"question": "Do you meet the income requirements for this scheme?", "explanation": "Many schemes have income-based eligibility"}
            ]
        
        conversation_state["eligibility_criteria"] = processed_eligibility
        conversation_state["eligibility_processed"] = True
    
    # # Get scheme details
    # scheme = get_scheme_by_id(scheme_id)
    # scheme_title = scheme["title"]
    # scheme_details = get_scheme_details(scheme_title)
    
    # print(f"Processing conversation for scheme: {scheme_title}")
    
    # # Log available scheme details for debugging
    # print(f"Available scheme details keys: {list(scheme_details.keys() if scheme_details else [])}")
    
    # # Get LLM for conversation
    # llm = get_llm()
    
    # # Process eligibility criteria if not already done
    # if not conversation_state["eligibility_processed"]:
    #     raw_eligibility = scheme_details.get("eligibility", [])
    #     processed_eligibility = []
        
    #     # Process eligibility criteria with LLM to make them clearer and more organized
    #     if raw_eligibility:
    #         prompt = PromptTemplate.from_template("""
    #         You are processing eligibility criteria for a government scheme. Review the following raw eligibility criteria:
            
    #         Scheme: {scheme_title}
    #         Raw Eligibility Criteria: {raw_eligibility}
            
    #         Process these into a clear, organized list that:
    #         1. Groups related criteria together
    #         2. Converts complex language into simpler, conversational questions
    #         3. Organizes criteria in a logical order (from basic to specific)
    #         4. Adds brief explanations where needed for clarity
            
    #         Return only a JSON array of structured eligibility criteria objects with:
    #         - question: The eligibility question in conversational format
    #         - explanation: Brief explanation of why this is required or what it means (optional)
    #         - related_documents: Any documents related to this criterion (optional)
            
    #         Example output format:
    #         [
    #           {
    #             "question": "Are you a resident of India?", 
    #             "explanation": "This scheme is only available to Indian residents",
    #             "related_documents": ["Residence proof"]
    #           },
    #           ...
    #         ]
    #         """)
            
    #         try:
    #             result = llm.invoke(prompt.format(
    #                 scheme_title=scheme_title,
    #                 raw_eligibility=json.dumps(raw_eligibility)
    #             ))
                
    #             # Extract JSON from response
    #             import re
    #             json_match = re.search(r'\[\s*\{.+\}\s*\]', result.content, re.DOTALL)
    #             if json_match:
    #                 try:
    #                     processed_eligibility = json.loads(json_match.group(0))
    #                 except json.JSONDecodeError:
    #                     # Fallback if JSON parsing fails
    #                     processed_eligibility = [{"question": item} for item in raw_eligibility]
    #             else:
    #                 # Fallback if regex fails
    #                 processed_eligibility = [{"question": item} for item in raw_eligibility]
    #         except Exception as e:
    #             print(f"Error processing eligibility criteria: {e}")
    #             processed_eligibility = [{"question": item} for item in raw_eligibility]
        
    #     # If no eligibility criteria or processing failed, create generic ones
    #     if not processed_eligibility:
    #         processed_eligibility = [
    #             {"question": "Are you a resident of India?", "explanation": "This scheme is available to Indian residents"},
    #             {"question": "Do you have a valid ID proof?", "explanation": "Required for verification", "related_documents": ["Aadhaar Card", "Voter ID", "PAN Card"]},
    #             {"question": "Do you meet the income requirements for this scheme?", "explanation": "Many schemes have income-based eligibility"}
    #         ]
        
    #     conversation_state["eligibility_criteria"] = processed_eligibility
    #     conversation_state["eligibility_processed"] = True
    
    # Process benefits if not already done
    if not conversation_state["benefits_processed"]:
        raw_benefits = scheme_details.get("benefits", ["This scheme provides financial assistance and support."])
        
        # Process benefits with LLM to make them clearer and better organized
        prompt = PromptTemplate.from_template("""
        Process and structure the benefits of the following scheme:
        
        Scheme: {scheme_title}
        Raw Benefits: {raw_benefits}
        
        Convert these into a structured format with:
        1. A brief overview summary
        2. Key benefits organized by category
        3. Clear explanations of each benefit's value
        
        Return only a JSON object with:
        - summary: A 1-2 sentence overview of overall benefits
        - key_benefits: Array of benefit objects with "title" and "description" for each benefit
        
        Example format:
        {
          "summary": "This scheme provides financial and educational support to eligible students.",
          "key_benefits": [
            {
              "title": "Monthly Stipend", 
              "description": "₹3,000 per month to cover living expenses"
            },
            ...
          ]
        }
        """)
        
        try:
            result = llm.invoke(prompt.format(
                scheme_title=scheme_title,
                raw_benefits=json.dumps(raw_benefits)
            ))
            
            # Extract JSON from response
            import re
            json_match = re.search(r'\{[\s\S]*"summary"[\s\S]*"key_benefits"[\s\S]*\}', result.content)
            if json_match:
                try:
                    processed_benefits = json.loads(json_match.group(0))
                except json.JSONDecodeError:
                    # Fallback if JSON parsing fails
                    processed_benefits = {
                        "summary": "This scheme provides various benefits to eligible applicants.",
                        "key_benefits": [{"title": b, "description": ""} for b in raw_benefits]
                    }
            else:
                # Fallback if regex fails
                processed_benefits = {
                    "summary": "This scheme provides various benefits to eligible applicants.",
                    "key_benefits": [{"title": b, "description": ""} for b in raw_benefits]
                }
        except Exception as e:
            print(f"Error processing benefits: {e}")
            processed_benefits = {
                "summary": "This scheme provides various benefits to eligible applicants.",
                "key_benefits": [{"title": b, "description": ""} for b in raw_benefits]
            }
        
        conversation_state["benefits_data"] = processed_benefits
        conversation_state["benefits_processed"] = True
    
    # Process FAQs if not already done
    if not conversation_state["faqs_processed"]:
        # Initialize processed FAQs
        processed_faqs = []
        
        # Check if FAQs are available in scheme details
        if "faqs" in scheme_details:
            # Handle different FAQ formats
            if isinstance(scheme_details["faqs"], list):
                # Handle list of simple strings
                if all(isinstance(item, str) for item in scheme_details["faqs"]):
                    faqs_data = scheme_details["faqs"]
                    
                    # Process with LLM to generate answers and better questions
                    prompt = PromptTemplate.from_template("""
                    You need to process a list of FAQ questions for a government scheme and provide appropriate answers:
                    
                    Scheme: {scheme_title}
                    Scheme Details: {scheme_details}
                    FAQ Questions: {faqs_data}
                    
                    For each question, provide a clear, helpful answer based on the available scheme information.
                    
                    Return only a JSON array of FAQ objects with:
                    - question: The original or improved question
                    - answer: A helpful, conversational answer
                    - category: A category label for the question (e.g., "Eligibility", "Application", "Benefits", "Documents", "General")
                    
                    Example format:
                    [
                      {
                        "question": "How do I apply for this scheme?",
                        "answer": "You can apply online through the official portal or visit your nearest government office. You'll need to fill out the application form and submit the required documents.",
                        "category": "Application"
                      },
                      ...
                    ]
                    """)
                    
                    try:
                        result = llm.invoke(prompt.format(
                            scheme_title=scheme_title,
                            scheme_details=json.dumps(scheme_details),
                            faqs_data=json.dumps(faqs_data)
                        ))
                        
                        # Extract JSON from response
                        import re
                        json_match = re.search(r'\[\s*\{.+\}\s*\]', result.content, re.DOTALL)
                        if json_match:
                            try:
                                processed_faqs = json.loads(json_match.group(0))
                            except json.JSONDecodeError:
                                # Fallback if JSON parsing fails
                                processed_faqs = [{"question": q, "answer": "Please contact the relevant department for more information.", "category": "General"} for q in faqs_data]
                        else:
                            # Fallback if regex fails
                            processed_faqs = [{"question": q, "answer": "Please contact the relevant department for more information.", "category": "General"} for q in faqs_data]
                    except Exception as e:
                        print(f"Error processing FAQs: {e}")
                        processed_faqs = [{"question": q, "answer": "Please contact the relevant department for more information.", "category": "General"} for q in faqs_data]
                
                # Handle list of dicts with question/answer pairs
                elif all(isinstance(item, dict) and "question" in item and "answer" in item for item in scheme_details["faqs"]):
                    # Already structured, just add categories
                    for item in scheme_details["faqs"]:
                        processed_item = item.copy()
                        
                        # Determine category from question content
                        question_lower = item["question"].lower()
                        if any(word in question_lower for word in ["eligible", "qualify", "criteria"]):
                            processed_item["category"] = "Eligibility"
                        elif any(word in question_lower for word in ["apply", "application", "form", "submit"]):
                            processed_item["category"] = "Application"
                        elif any(word in question_lower for word in ["benefit", "provide", "receive", "get"]):
                            processed_item["category"] = "Benefits"
                        elif any(word in question_lower for word in ["document", "certificate", "proof"]):
                            processed_item["category"] = "Documents"
                        else:
                            processed_item["category"] = "General"
                        
                        processed_faqs.append(processed_item)
            elif isinstance(scheme_details["faqs"], dict):
                # Convert dict to list format
                for question, answer in scheme_details["faqs"].items():
                    # Determine category from question content
                    question_lower = question.lower()
                    if any(word in question_lower for word in ["eligible", "qualify", "criteria"]):
                        category = "Eligibility"
                    elif any(word in question_lower for word in ["apply", "application", "form", "submit"]):
                        category = "Application"
                    elif any(word in question_lower for word in ["benefit", "provide", "receive", "get"]):
                        category = "Benefits"
                    elif any(word in question_lower for word in ["document", "certificate", "proof"]):
                        category = "Documents"
                    else:
                        category = "General"
                    
                    processed_faqs.append({
                        "question": question,
                        "answer": answer,
                        "category": category
                    })
        
        # If no FAQs were found or processing failed, create generic ones
        if not processed_faqs:
            # Generate common FAQs based on scheme details
            prompt = PromptTemplate.from_template("""
            Generate common FAQs for the following government scheme:
            
            Scheme: {scheme_title}
            Scheme Details: {scheme_details}
            
            Create a comprehensive list of 5-7 frequently asked questions that potential applicants might have.
            For each question, provide a clear, helpful answer based on the available scheme information.
            
            Return only a JSON array of FAQ objects with:
            - question: A natural, conversational question
            - answer: A helpful, informative answer
            - category: A category label for the question (e.g., "Eligibility", "Application", "Benefits", "Documents", "General")
            
            Example format:
            [
              {
                "question": "Who is eligible for this scheme?",
                "answer": "Indian citizens between the ages of 18-35 who meet the income criteria of annual household income below ₹3 lakhs are eligible for this scheme.",
                "category": "Eligibility"
              },
              ...
            ]
            """)
            
            try:
                result = llm.invoke(prompt.format(
                    scheme_title=scheme_title,
                    scheme_details=json.dumps(scheme_details)
                ))
                
                # Extract JSON from response
                import re
                json_match = re.search(r'\[\s*\{.+\}\s*\]', result.content, re.DOTALL)
                if json_match:
                    try:
                        processed_faqs = json.loads(json_match.group(0))
                    except json.JSONDecodeError:
                        # Fallback to generic FAQs
                        processed_faqs = get_generic_faqs(scheme_title)
                else:
                    # Fallback to generic FAQs
                    processed_faqs = get_generic_faqs(scheme_title)
            except Exception as e:
                print(f"Error generating FAQs: {e}")
                # Fallback to generic FAQs
                processed_faqs = get_generic_faqs(scheme_title)
        
        conversation_state["faqs_data"] = processed_faqs
        conversation_state["faqs_processed"] = True
    
    # Process documents if not already done
    if not conversation_state["documents_processed"]:
        raw_documents = scheme_details.get("documents_required", [])
        
        if raw_documents:
            # Process documents with LLM to add more context
            prompt = PromptTemplate.from_template("""
            Process the list of required documents for the following scheme:
            
            Scheme: {scheme_title}
            Raw Documents Required: {raw_documents}
            
            For each document, provide additional helpful context.
            
            Return only a JSON array of document objects with:
            - name: The name of the document
            - purpose: Brief explanation of why this document is needed
            - how_to_obtain: Brief guidance on how to get this document (if not common)
            - format: Any specific format requirements (if known)
            
            Example format:
            [
              {
                "name": "Aadhaar Card",
                "purpose": "Proof of identity and address",
                "how_to_obtain": "Visit nearest Aadhaar enrollment center if you don't have one",
                "format": "Original or self-attested photocopy"
              },
              ...
            ]
            """)
            
            try:
                result = llm.invoke(prompt.format(
                    scheme_title=scheme_title,
                    raw_documents=json.dumps(raw_documents)
                ))
                
                # Extract JSON from response
                import re
                json_match = re.search(r'\[\s*\{.+\}\s*\]', result.content, re.DOTALL)
                if json_match:
                    try:
                        processed_documents = json.loads(json_match.group(0))
                    except json.JSONDecodeError:
                        # Fallback if JSON parsing fails
                        processed_documents = [{"name": doc, "purpose": "Required for verification"} for doc in raw_documents]
                else:
                    # Fallback if regex fails
                    processed_documents = [{"name": doc, "purpose": "Required for verification"} for doc in raw_documents]
            except Exception as e:
                print(f"Error processing documents: {e}")
                processed_documents = [{"name": doc, "purpose": "Required for verification"} for doc in raw_documents]
        else:
            # Generic document requirements
            processed_documents = [
                {
                    "name": "Identity Proof",
                    "purpose": "To verify your identity",
                    "how_to_obtain": "Common documents include Aadhaar Card, Voter ID, PAN Card",
                    "format": "Original or self-attested photocopy"
                },
                {
                    "name": "Address Proof",
                    "purpose": "To verify your residence address",
                    "how_to_obtain": "Utility bills, rental agreement, or any government ID with address",
                    "format": "Recent document (usually not older than 3 months)"
                },
                {
                    "name": "Income Certificate",
                    "purpose": "To verify you meet income eligibility criteria",
                    "how_to_obtain": "From local revenue office or municipality",
                    "format": "Original document with official seal"
                }
            ]
        
        conversation_state["documents_data"] = processed_documents
        conversation_state["documents_processed"] = True
    
    # Process application steps if not already done
    if not conversation_state["application_processed"]:
        # Extract application steps from scheme details
        raw_steps = []
        if "application_process" in scheme_details:
            raw_steps = scheme_details["application_process"]
        
        # Create generic steps if not available
        if not raw_steps:
            raw_steps = [
                "Visit the official website or nearest government office",
                "Fill out the application form with personal details",
                "Submit required documents as per eligibility criteria",
                "Track your application using the provided reference number",
                "Wait for verification and approval process"
            ]
        
        # Process application steps with LLM to make them clearer and more organized
        prompt = PromptTemplate.from_template("""
        You are processing application steps for a government scheme. Review the following raw application steps:
        
        Scheme: {scheme_title}
        Raw Application Steps: {raw_steps}
        
        Process these into a clear, organized list that:
        1. Ensures steps are in logical order
        2. Breaks down complex steps into simpler sub-steps
        3. Adds brief explanations where needed for clarity
        4. Links steps to required documents where appropriate
        
        Return only a JSON array of structured application step objects with:
        - step: The step description in clear language
        - explanation: Brief explanation of what this involves (optional)
        - related_documents: Any documents needed for this step (optional)
        - online_option: Whether this can be done online (boolean, optional)
        - offline_option: Whether this can be done offline (boolean, optional)
        
        Example output format:
        [
          {
            "step": "Create an account on the official portal", 
            "explanation": "This lets you track your application and receive updates",
            "online_option": true
          },
          ...
        ]
        """)
        
        try:
            result = llm.invoke(prompt.format(
                scheme_title=scheme_title,
                raw_steps=json.dumps(raw_steps)
            ))
            
            # Extract JSON from response
            import re
            json_match = re.search(r'\[\s*\{.+\}\s*\]', result.content, re.DOTALL)
            if json_match:
                try:
                    processed_steps = json.loads(json_match.group(0))
                except json.JSONDecodeError:
                    # Fallback if JSON parsing fails
                    processed_steps = [{"step": item} for item in raw_steps]
            else:
                # Fallback if regex fails
                processed_steps = [{"step": item} for item in raw_steps]
        except Exception as e:
            print(f"Error processing application steps: {e}")
            processed_steps = [{"step": item} for item in raw_steps]
        
        # Extract official links
        official_links = []
        if "official_links" in scheme_details:
            for link_data in scheme_details["official_links"]:
                if isinstance(link_data, dict):
                    link_text = f"{link_data.get('title', 'Official Link')}: {link_data.get('url', '')}"
                    official_links.append(link_text)
                else:
                    official_links.append(str(link_data))
        
        # Save to conversation state
        conversation_state["application_steps"] = processed_steps
        conversation_state["official_links"] = official_links
        conversation_state["application_processed"] = True
    
    # Now handle the conversation based on the current stage
    if conversation_state["current_stage"] == "introduction":
        # Introductory message explaining why this scheme was selected
        prompt = PromptTemplate.from_template("""
        You are a government scheme advisor chatbot. Introduce the following scheme to the user:
        
        Scheme: {scheme_title}
        Description: {scheme_description}
        
        Scheme Details: {scheme_details}
        Number of eligibility criteria: {num_criteria}
        
        Tasks:
        1. Start with a brief, warm welcome
        2. Explain why this scheme might be suitable for them (2-3 sentences)
        3. Mention that you'd like to check if they meet the eligibility criteria
        4. Briefly mention there are {num_criteria} key eligibility points to check
        5. Ask if they're ready to check their eligibility
        
        Keep the response conversational, friendly and concise.
        """)
        
        result = llm.invoke(prompt.format(
            scheme_title=scheme_title,
            scheme_description=scheme["description"],
            scheme_details=json.dumps(scheme_details),
            num_criteria=len(conversation_state["eligibility_criteria"])
        ))
        
        conversation_state["current_stage"] = "eligibility_check"
        
        # Suggested responses
        suggested_responses = ["Yes, I'm ready to check eligibility", "Tell me more about the benefits first"]
        
        return {
            "message": result.content,
            "suggested_responses": suggested_responses,
            "conversation_state": conversation_state,
            "show_next_button": False
        }
    
    elif conversation_state["current_stage"] == "eligibility_check":
        # Check if user wants to hear benefits first
        if "benefits" in user_message.lower() or "tell me more" in user_message.lower():
            benefits_data = conversation_state["benefits_data"]
            
            # Direct presentation of benefits (no LLM call here)
            summary = benefits_data.get("summary", "This scheme provides various benefits to eligible applicants.")
            key_benefits = benefits_data.get("key_benefits", [])
            
            # Format the message
            message = f"**Benefits of {scheme_title}**\n\n{summary}\n\n"
            
            if key_benefits:
                message += "**Key Benefits:**\n\n"
                for i, benefit in enumerate(key_benefits, 1):
                    title = benefit.get("title", f"Benefit {i}")
                    description = benefit.get("description", "")
                    message += f"**{i}. {title}**\n{description}\n\n"
            
            message += "Would you like to check your eligibility for this scheme now?"
            
            conversation_state["benefits_explained"] = True
            
            # Suggested responses
            suggested_responses = ["Yes, let's check my eligibility now"]
            
            return {
                "message": message,
                "suggested_responses": suggested_responses,
                "conversation_state": conversation_state,
                "show_next_button": False
            }
        
        # Start or continue eligibility checks
        eligibility_criteria = conversation_state["eligibility_criteria"]
        current_index = conversation_state["current_eligibility_index"]
        
        # If we have criteria to check
        if eligibility_criteria and current_index < len(eligibility_criteria):
            current_criterion = eligibility_criteria[current_index]
            
            # First, analyze user's response to previous criterion if not the first one
            if current_index > 0 or (current_index == 0 and "yes" in user_message.lower()):
                # Add explicit negative word detection
                negative_words = ["no", "don't", "dont", "not", "can't", "cant", "won't", "wont", "haven't", "havent"]
                prev_response_negative = any(word in user_message.lower() for word in negative_words)
                prev_response_positive = any(word in user_message.lower() for word in ["yes", "have", "i do", "already", "complete"])
                
                # If explicitly negative OR not positive (except for the initial eligibility check)
                if prev_response_negative or (not prev_response_positive and not any(phrase in user_message.lower() for phrase in ["ready to check", "let's check", "check my eligibility"])):
                    # User doesn't meet previous criterion - provide guidance
                    prev_criterion = eligibility_criteria[current_index-1] if current_index > 0 else {"question": "readiness"}
                    prev_question = prev_criterion.get("question", "this eligibility criterion")
                    related_docs = prev_criterion.get("related_documents", [])
                    
                    prompt = PromptTemplate.from_template("""
                    The user indicated they don't meet an eligibility criterion or need help with it:
                    
                    Criterion: {criterion}
                    Related documents: {related_docs}
                    User response: {user_message}
                    
                    Provide helpful guidance on:
                    1. Why this criterion is important
                    2. How they can meet this requirement (get document/certificate)
                    3. Where to go or what office to contact (in general terms)
                    4. Ask if they want to continue checking other criteria anyway
                    
                    Be supportive, helpful, and understanding. Don't make up specific locations or procedures if you don't know them.
                    """)
                    
                    result = llm.invoke(prompt.format(
                        criterion=prev_question,
                        related_docs=json.dumps(related_docs),
                        user_message=user_message
                    ))
                    
                    # Suggested responses
                    suggested_responses = ["Yes, let's check other criteria", "How do I get this document?"]
                    
                    return {
                        "message": result.content,
                        "suggested_responses": suggested_responses,
                        "conversation_state": conversation_state,
                        "show_next_button": False
                    }
            
            # Ask about current criterion
            question = current_criterion.get("question", "Do you meet this eligibility criterion?")
            explanation = current_criterion.get("explanation", "")
            related_docs = current_criterion.get("related_documents", [])
            
            prompt = PromptTemplate.from_template("""
            Ask the user about the following eligibility criterion in a conversational way:
            
            Question: {question}
            Explanation: {explanation}
            Related documents: {related_docs}
            
            Format your question to check if they meet this specific criterion. Make it sound like a natural conversation, not a form.
            Explain briefly why this criterion is required for the scheme based on the explanation provided.
            If there are related documents, briefly mention they would need these documents as proof.
            Don't use placeholders or generic text if you don't have specific information.
            """)
            
            result = llm.invoke(prompt.format(
                question=question,
                explanation=explanation,
                related_docs=json.dumps(related_docs)
            ))
            
            # Move to next criterion for next interaction
            conversation_state["current_eligibility_index"] += 1
            
            # Suggested responses
            suggested_responses = ["Yes, I meet this criterion", "No, I don't have this"]
            
            return {
                "message": result.content,
                "suggested_responses": suggested_responses,
                "conversation_state": conversation_state,
                "show_next_button": False
            }
        else:
            # All criteria checked or no criteria
            conversation_state["eligibility_checked"] = True
            conversation_state["current_stage"] = "application_process"
            
            prompt = PromptTemplate.from_template("""
            The user has completed the eligibility check for the scheme:
            
            Scheme: {scheme_title}
            
            Create a message that:
            1. Confirms they've completed checking their eligibility criteria
            2. Congratulates them on their potential eligibility (without making absolute promises)
            3. Asks if they would like to learn about the application process next
            
            Be conversational, positive, and friendly. Do not use any placeholders in your response.
            """)
            
            result = llm.invoke(prompt.format(scheme_title=scheme_title))
            
            # Suggested responses
            suggested_responses = ["Yes, tell me how to apply", "I have more questions about eligibility"]
            
            return {
                "message": result.content,
                "suggested_responses": suggested_responses,
                "conversation_state": conversation_state,
                "show_next_button": True  # Show next button for application process
            }
    
    elif conversation_state["current_stage"] == "application_process":
        # Initialize application process if not already started
        if not conversation_state["application_started"]:
            # Introduction to application process
            application_steps = conversation_state["application_steps"]
            documents_data = conversation_state["documents_data"]
            official_links = conversation_state.get("official_links", [])
            
            prompt = PromptTemplate.from_template("""
            Introduce the application process for the scheme:
            
            Scheme: {scheme_title}
            Application Steps: {application_steps}
            Required Documents: {documents_data}
            Official Links: {official_links}
            
            Create a message that:
            1. Briefly introduces the application process
            2. Mentions the number of steps involved ({num_steps})
            3. If there are official links available, briefly mention them
            4. If there are required documents, briefly mention that documents will be needed
            5. Explains that you'll guide them through each step one by one
            6. Asks if they're ready to begin
            
            Be conversational, friendly and clear. Don't list all documents or links yet - just give an overview.
            """)
            
            result = llm.invoke(prompt.format(
                scheme_title=scheme_title,
                application_steps=json.dumps(application_steps),
                documents_data=json.dumps(documents_data),
                official_links=json.dumps(official_links),
                num_steps=len(application_steps)
            ))
            
            conversation_state["application_started"] = True
            
            # Suggested responses
            suggested_responses = ["Yes, let's start with the application", "What documents will I need?", "Can you share the official links?"]
            
            return {
                "message": result.content,
                "suggested_responses": suggested_responses,
                "conversation_state": conversation_state,
                "show_next_button": True
            }
        
        # If user asks about documents
        if "documents" in user_message.lower() or "papers" in user_message.lower() or "what documents" in user_message.lower():
            documents_data = conversation_state["documents_data"]
            
            # Direct presentation of documents (no LLM call here)
            message = f"**Required Documents for {scheme_title}**\n\n"
            
            for i, doc in enumerate(documents_data, 1):
                name = doc.get("name", f"Document {i}")
                purpose = doc.get("purpose", "")
                how_to_obtain = doc.get("how_to_obtain", "")
                format_req = doc.get("format", "")
                
                message += f"**{i}. {name}**\n"
                if purpose:
                    message += f"Purpose: {purpose}\n"
                if how_to_obtain:
                    message += f"How to obtain: {how_to_obtain}\n"
                if format_req:
                    message += f"Format: {format_req}\n"
                message += "\n"
            
            message += "Do you have all these documents or need help obtaining any of them?"
            
            conversation_state["documents_discussed"] = True
            
            # Suggested responses
            suggested_responses = ["I have all the documents", "How do I get an income certificate?", "Let's continue with the application"]
            
            return {
                "message": message,
                "suggested_responses": suggested_responses,
                "conversation_state": conversation_state,
                "show_next_button": True
            }
        
        # If user asks about official links
        if "links" in user_message.lower() or "website" in user_message.lower() or "official" in user_message.lower():
            official_links = conversation_state.get("official_links", [])
            
            # Direct presentation of links (no LLM call here)
            message = f"**Official Links for {scheme_title}**\n\n"
            
            if official_links:
                for i, link in enumerate(official_links, 1):
                    message += f"{i}. {link}\n"
            else:
                message += "No specific links are available for this scheme. You can search for more information on the relevant ministry or department website.\n"
            
            message += "\nThese links will help you access official information and application portals. Would you like to continue with the application process?"
            
            conversation_state["official_links_shared"] = True
            
            # Suggested responses
            suggested_responses = ["Thank you for the links", "Let's continue with the application"]
            
            return {
                "message": message,
                "suggested_responses": suggested_responses,
                "conversation_state": conversation_state,
                "show_next_button": True
            }
        
        # Guide through application steps
        application_steps = conversation_state["application_steps"]
        current_step_index = conversation_state["current_step_index"]
        
        # Check if we have any steps left
        if current_step_index < len(application_steps):
            current_step_data = application_steps[current_step_index]
            
            # Extract step information
            step_description = current_step_data.get("step", "Complete this step of the application process")
            explanation = current_step_data.get("explanation", "")
            related_docs = current_step_data.get("related_documents", [])
            online_option = current_step_data.get("online_option", False)
            offline_option = current_step_data.get("offline_option", False)
            
            prompt = PromptTemplate.from_template("""
            Explain the following application step in detail:
            
            Scheme: {scheme_title}
            Step {step_number} of {total_steps}: {step_description}
            Explanation: {explanation}
            Related documents: {related_docs}
            Can be done online: {online_option}
            Can be done offline: {offline_option}
            
            Create a helpful explanation that:
            1. Describes what this step involves in detail
            2. Provides practical tips for completing it successfully
            3. If there are related documents, explain what they're needed for
            4. If it can be done online, explain the online process; if offline, explain where to go
            5. Addresses common issues or questions about this step
            
            At the end, ask if they understand or have questions about this step.
            Be conversational, helpful and thorough. If you don't have specific information about a detail, provide general guidance but be clear that they should verify with official sources.
            """)
            
            result = llm.invoke(prompt.format(
                scheme_title=scheme_title,
                step_number=current_step_index + 1,
                total_steps=len(application_steps),
                step_description=step_description,
                explanation=explanation,
                related_docs=json.dumps(related_docs),
                online_option=str(online_option),
                offline_option=str(offline_option)
            ))
            
            # Move to next step for next interaction
            conversation_state["current_step_index"] += 1
            
            # Check if this is the last step
            next_button = current_step_index < len(application_steps) - 1
            
            # Suggested responses
            suggested_responses = ["I understand, let's continue", "I have a question about this step"]
            
            return {
                "message": result.content,
                "suggested_responses": suggested_responses,
                "conversation_state": conversation_state,
                "show_next_button": next_button
            }
        else:
            # All steps explained, move to FAQ stage
            conversation_state["current_stage"] = "faq"
            
            prompt = PromptTemplate.from_template("""
            The user has completed learning about the application process:
            
            Scheme: {scheme_title}
            
            Create a message that:
            1. Congratulates them for going through all application steps
            2. Summarizes the key points about the application process
            3. Asks if they have any other questions about the scheme
            4. Mentions you're available to help with FAQs about the scheme
            
            Be conversational, friendly and supportive.
            """)
            
            result = llm.invoke(prompt.format(scheme_title=scheme_title))
            
            # Suggested responses
            suggested_responses = ["I have a question", "What are the common FAQs?", "Thank you for your help"]
            
            return {
                "message": result.content,
                "suggested_responses": suggested_responses,
                "conversation_state": conversation_state,
                "show_next_button": False
            }
    
    elif conversation_state["current_stage"] == "faq":
        # If user asks for common FAQs
        if "common faqs" in user_message.lower() or "what are the faqs" in user_message.lower() or "what are the common faqs" in user_message.lower():
            faqs_data = conversation_state["faqs_data"]
            
            if faqs_data:
                # Group FAQs by category
                faqs_by_category = {}
                for faq in faqs_data:
                    category = faq.get("category", "General")
                    if category not in faqs_by_category:
                        faqs_by_category[category] = []
                    faqs_by_category[category].append(faq)
                
                # Format the message
                message = f"**Frequently Asked Questions about {scheme_title}**\n\n"
                
                for category, category_faqs in faqs_by_category.items():
                    message += f"**{category} Questions:**\n"
                    for i, faq in enumerate(category_faqs, 1):
                        message += f"{i}. {faq['question']}\n"
                    message += "\n"
                
                message += "Which of these questions would you like me to answer in detail?"
                
                # Get first two FAQs for suggested responses
                if len(faqs_data) > 0:
                    suggested_responses = [faqs_data[0]["question"][:40] + "..." if len(faqs_data[0]["question"]) > 40 else faqs_data[0]["question"]]
                    if len(faqs_data) > 1:
                        suggested_responses.append(faqs_data[1]["question"][:40] + "..." if len(faqs_data[1]["question"]) > 40 else faqs_data[1]["question"])
                else:
                    suggested_responses = ["I have a different question"]
                
                return {
                    "message": message,
                    "suggested_responses": suggested_responses,
                    "conversation_state": conversation_state,
                    "show_next_button": False
                }
            else:
                # No FAQs found
                message = f"I don't have any pre-defined FAQs for {scheme_title}, but I'm happy to answer any specific questions you might have about the scheme."
                suggested_responses = ["How long does the application process take?", "What happens after I submit my application?"]
                
                return {
                    "message": message,
                    "suggested_responses": suggested_responses,
                    "conversation_state": conversation_state,
                    "show_next_button": False
                }
        
        # Check if user question matches any FAQ
        faqs_data = conversation_state["faqs_data"]
        user_question_lower = user_message.lower()
        
        for faq in faqs_data:
            question = faq.get("question", "")
            answer = faq.get("answer", "")
            
            # Check for substantial overlap in the question
            if question.lower() in user_question_lower or user_question_lower in question.lower():
                # Direct presentation of answer (no LLM call here)
                message = f"**{question}**\n\n{answer}\n\nDo you have any other questions about the scheme?"
                
                # Add to answered questions
                conversation_state["questions_answered"].append(question)
                
                # Get other FAQs for suggested responses
                other_questions = [q["question"] for q in faqs_data if q["question"] != question and q["question"] not in conversation_state["questions_answered"]]
                suggested_responses = []
                
                if other_questions:
                    suggested_responses = [other_questions[0][:40] + "..." if len(other_questions[0]) > 40 else other_questions[0]]
                    if len(other_questions) > 1:
                        suggested_responses.append(other_questions[1][:40] + "..." if len(other_questions[1]) > 40 else other_questions[1])
                else:
                    suggested_responses = ["No more questions, thank you"]
                
                return {
                    "message": message,
                    "suggested_responses": suggested_responses,
                    "conversation_state": conversation_state,
                    "show_next_button": False
                }
        
        # Answer user's specific question using LLM
        prompt = PromptTemplate.from_template("""
        Answer the user's question about the scheme:
        
        Scheme: {scheme_title}
        Scheme Details: {scheme_details}
        User Question: {user_question}
        
        Provide a helpful, accurate answer based on the available information. If you don't know the specific answer, give general guidance but clearly state that they should verify with the official sources.
        
        Be conversational, helpful and concise.
        """)
        
        result = llm.invoke(prompt.format(
            scheme_title=scheme_title,
            scheme_details=json.dumps(scheme_details),
            user_question=user_message
        ))
        
        # Add to answered questions
        conversation_state["questions_answered"].append(user_message)
        
        # Suggested responses
        suggested_responses = ["I have another question", "What are the common FAQs?", "Thank you, that's all I needed"]
        
        return {
            "message": result.content,
            "suggested_responses": suggested_responses,
            "conversation_state": conversation_state,
            "show_next_button": False
        }
    
    # Default fallback for any other stage
    prompt = PromptTemplate.from_template("""
    The user has sent the following message during a conversation about a government scheme:
    
    Scheme: {scheme_title}
    User Message: {user_message}
    
    Respond helpfully, addressing their query or comment in a conversational way. If you're not sure what they're asking, politely ask for clarification.
    """)
    
    result = llm.invoke(prompt.format(
        scheme_title=scheme_title,
        user_message=user_message
    ))
    
    return {
        "message": result.content,
        "suggested_responses": ["Tell me more about eligibility", "How do I apply?", "What are the benefits?"],
        "conversation_state": conversation_state,
        "show_next_button": False
    }

# Helper function to generate generic FAQs
def get_generic_faqs(scheme_title):
    return [
        {
            "question": "How long does the application process take?", 
            "answer": "Processing times vary by scheme and location, but typically takes 4-6 weeks after submission. You can check the status online or at the relevant office.",
            "category": "Application"
        },
        {
            "question": "What happens after I submit my application?", 
            "answer": "After submission, your application goes through verification, where officials check your details and documents. You'll usually receive a confirmation and reference number for tracking.",
            "category": "Application"
        },
        {
            "question": "Who can I contact if I have issues with my application?", 
            "answer": "For issues, contact the relevant government department handling the scheme or visit the local office. Keep your application number handy when making inquiries.",
            "category": "General"
        },
        {
            "question": "Can I apply for multiple schemes simultaneously?", 
            "answer": "Yes, you can generally apply for multiple government schemes if you meet the eligibility criteria for each one. There's no restriction on applying to different schemes.",
            "category": "Application"
        },
        {
            "question": "How will I be notified if my application is approved?", 
            "answer": "Most schemes notify through SMS, email, or postal mail. Some may require you to check status online using your application reference number.",
            "category": "Application"
        }
    ]

# Translation API service
def translate_text(text, source_language="tamil", target_language="english"):
    # Using Google LLM for translation
    prompt = PromptTemplate.from_template("""
    Translate the following text from {source_language} to {target_language}:
    
    {text}
    
    Provide only the translated text without any explanations or additional comments.
    """)
    
    llm = get_llm()
    result = llm.invoke(prompt.format(
        source_language=source_language,
        target_language=target_language,
        text=text
    ))
    
    return result.content

# # Handle chatbot conversation for a scheme
# def handle_chat_conversation(scheme_id, user_message, conversation_state=None):
#     # Initialize conversation state if not provided
#     if conversation_state is None:
#         conversation_state = {
#             "current_stage": "introduction",
#             "eligibility_checked": False,
#             "eligibility_criteria": [],
#             "current_eligibility_index": 0,
#             "application_started": False,
#             "application_steps": [],
#             "current_step_index": 0,
#             "questions_answered": [],
#             "benefits_explained": False,
#             "faqs_offered": False,
#             "documents_discussed": [],
#             "official_links_shared": False
#         }
    
#     # Get scheme details
#     scheme = get_scheme_by_id(scheme_id)
#     scheme_title = scheme["title"]
#     scheme_details = get_scheme_details(scheme_title)
    
#     print(f"Processing conversation for scheme: {scheme_title}")
    
#     # Log available scheme details for debugging
#     print(f"Available scheme details keys: {list(scheme_details.keys() if scheme_details else [])}")
    
#     # Get LLM for conversation
#     llm = get_llm()
    
#     # Different prompts based on conversation stage
#     if conversation_state["current_stage"] == "introduction":
#         # Prepare eligibility criteria from scheme details
#         eligibility_criteria = scheme_details.get("eligibility", [])
#         conversation_state["eligibility_criteria"] = eligibility_criteria
        
#         # Introductory message explaining why this scheme was selected
#         prompt = PromptTemplate.from_template("""
#         You are a government scheme advisor chatbot. Introduce the following scheme to the user:
        
#         Scheme: {scheme_title}
#         Description: {scheme_description}
        
#         Scheme Details: {scheme_details}
        
#         Tasks:
#         1. Start with a brief, warm welcome
#         2. Explain why this scheme might be suitable for them (2-3 sentences)
#         3. Mention that you'd like to check if they meet the eligibility criteria
#         4. Ask if they're ready to check their eligibility
        
#         Keep the response conversational, friendly and concise.
#         """)
        
#         result = llm.invoke(prompt.format(
#             scheme_title=scheme_title,
#             scheme_description=scheme["description"],
#             scheme_details=json.dumps(scheme_details)
#         ))
        
#         conversation_state["current_stage"] = "eligibility_check"
        
#         # Suggested responses
#         suggested_responses = ["Yes, I'm ready to check eligibility", "Tell me more about the benefits first"]
        
#         return {
#             "message": result.content,
#             "suggested_responses": suggested_responses,
#             "conversation_state": conversation_state,
#             "show_next_button": False
#         }
    
#     elif conversation_state["current_stage"] == "eligibility_check":
#         # Check if user wants to hear benefits first
#         if "benefits" in user_message.lower() or "tell me more" in user_message.lower():
#             benefits = scheme_details.get("benefits", ["This scheme provides financial assistance and support."])
            
#             prompt = PromptTemplate.from_template("""
#             Explain the benefits of the scheme to the user:
            
#             Scheme: {scheme_title}
#             Benefits: {benefits}
            
#             Keep it conversational, friendly and concise. At the end, ask if they're ready to check their eligibility now.
#             """)
            
#             result = llm.invoke(prompt.format(
#                 scheme_title=scheme_title,
#                 benefits=json.dumps(benefits)
#             ))
            
#             conversation_state["benefits_explained"] = True
            
#             # Suggested responses
#             suggested_responses = ["Yes, let's check my eligibility now"]
            
#             return {
#                 "message": result.content,
#                 "suggested_responses": suggested_responses,
#                 "conversation_state": conversation_state,
#                 "show_next_button": False
#             }
        
#         # Start or continue eligibility checks
#         eligibility_criteria = conversation_state["eligibility_criteria"]
#         current_index = conversation_state["current_eligibility_index"]
        
#         # If we have criteria to check
#         if eligibility_criteria and current_index < len(eligibility_criteria):
#             current_criterion = eligibility_criteria[current_index]
            
#             # First, analyze user's response to previous criterion if not the first one
#             if current_index > 0 or (current_index == 0 and "yes" in user_message.lower()):
#                 # Add explicit negative word detection
#                 negative_words = ["no", "don't", "dont", "not", "can't", "cant", "won't", "wont", "haven't", "havent"]
#                 prev_response_negative = any(word in user_message.lower() for word in negative_words)
#                 prev_response_positive = any(word in user_message.lower() for word in ["yes", "have", "i do", "already", "complete"])
                
#                 # If explicitly negative OR not positive (except for the initial eligibility check)
#                 if prev_response_negative or (not prev_response_positive and not user_message.strip().lower() == "yes, i'm ready to check eligibility"):
#                     # User doesn't meet previous criterion - provide guidance
#                     prev_criterion = eligibility_criteria[current_index-1] if current_index > 0 else "readiness"
                    
#                     prompt = PromptTemplate.from_template("""
#                     The user indicated they don't meet an eligibility criterion or need help with it:
                    
#                     Criterion: {criterion}
#                     User response: {user_message}
                    
#                     Provide helpful guidance on:
#                     1. Why this criterion is important
#                     2. How they can meet this requirement (get document/certificate)
#                     3. Where to go or what office to contact
#                     4. Ask if they want to continue checking other criteria anyway
                    
#                     Be supportive, helpful, and understanding. Don't make up specific locations or procedures if you don't know them.
#                     """)
                    
#                     result = llm.invoke(prompt.format(
#                         criterion=prev_criterion,
#                         user_message=user_message
#                     ))
                    
#                     # Suggested responses
#                     suggested_responses = ["Yes, let's check other criteria", "How do I get this document?"]
                    
#                     return {
#                         "message": result.content,
#                         "suggested_responses": suggested_responses,
#                         "conversation_state": conversation_state,
#                         "show_next_button": False
#                     }
            
#             # Ask about current criterion
#             prompt = PromptTemplate.from_template("""
#             Ask the user about the following eligibility criterion in a conversational way:
            
#             Criterion: {criterion}
#             See before asking the questions first chek all the list of eligibility criteria and make 
#             Format your question to check if they meet this specific criterion. Make it sound like a natural conversation, not a form.
#             Explain briefly why this criterion is required for the scheme. Dont gove placeholder if u dont ahv any answer
#             """)
            
#             result = llm.invoke(prompt.format(criterion=current_criterion))
            
#             # Move to next criterion for next interaction
#             conversation_state["current_eligibility_index"] += 1
            
#             # Suggested responses
#             suggested_responses = ["Yes, I meet this criterion", "No, I don't have this"]
            
#             return {
#                 "message": result.content,
#                 "suggested_responses": suggested_responses,
#                 "conversation_state": conversation_state,
#                 "show_next_button": False
#             }
#         else:
#             # All criteria checked or no criteria
#             conversation_state["eligibility_checked"] = True
#             conversation_state["current_stage"] = "application_process"
            
#             prompt = PromptTemplate.from_template("""
#             The user has completed the eligibility check for the scheme:
            
#             Scheme: {scheme_title}
            
#             Create a message that:
#             1. Confirms they've completed checking their eligibility criteria
#             2. Congratulates them on their potential eligibility (without making absolute promises)
#             3. Asks if they would like to learn about the application process next
            
#             Be conversational, positive, and friendly. Do not use any placeholders in your response.
#             """)
            
#             result = llm.invoke(prompt.format(scheme_title=scheme_title))
            
#             # Suggested responses
#             suggested_responses = ["Yes, tell me how to apply", "I have more questions about eligibility"]
            
#             return {
#                 "message": result.content,
#                 "suggested_responses": suggested_responses,
#                 "conversation_state": conversation_state,
#                 "show_next_button": True  # Show next button for application process
#             }
            
#             # result = llm.invoke(prompt.format(scheme_title=scheme_title))
            
#             # # Suggested responses
#             # suggested_responses = ["Yes, tell me how to apply", "I have more questions about eligibility"]
            
#             # return {
#             #     "message": result.content,
#             #     "suggested_responses": suggested_responses,
#             #     "conversation_state": conversation_state,
#             #     "show_next_button": True  # Show next button for application process
#             # }
#     elif conversation_state["current_stage"] == "application_process":
#             # Initialize application steps if not already done
#             if not conversation_state["application_started"]:
#                 application_steps = []
#                 required_documents = []
#                 official_links = []
                
#                 # Extract application steps from scheme details
#                 if "application_process" in scheme_details:
#                     application_steps = scheme_details["application_process"]
#                 else:
#                     # Create generic steps if not available
#                     application_steps = [
#                         "Visit the official website or nearest government office",
#                         "Fill out the application form with personal details",
#                         "Submit required documents as per eligibility criteria",
#                         "Track your application using the provided reference number",
#                         "Wait for verification and approval process"
#                     ]
                
#                 # Extract required documents
#                 if "documents_required" in scheme_details:
#                     required_documents = scheme_details["documents_required"]
                
#                 # Extract official links
#                 if "official_links" in scheme_details:
#                     for link_data in scheme_details["official_links"]:
#                         if isinstance(link_data, dict):
#                             link_text = f"{link_data.get('title', 'Official Link')}: {link_data.get('url', '')}"
#                             official_links.append(link_text)
#                         else:
#                             official_links.append(str(link_data))
                
#                 # Save to conversation state
#                 conversation_state["application_steps"] = application_steps
#                 conversation_state["required_documents"] = required_documents
#                 conversation_state["official_links"] = official_links
#                 conversation_state["application_started"] = True
                
#                 # Introduction to application process
#                 prompt = PromptTemplate.from_template("""
#                 Introduce the application process for the scheme:
                
#                 Scheme: {scheme_title}
#                 Application Steps: {application_steps}
#                 Required Documents: {required_documents}
#                 Official Links: {official_links}
                
#                 Create a message that:
#                 1. Briefly introduces the application process
#                 2. Mentions the number of steps involved
#                 3. If there are official links available, briefly mention them
#                 4. If there are required documents, briefly mention that documents will be needed
#                 5. Explains that you'll guide them through each step one by one
#                 6. Asks if they're ready to begin
                
#                 Be conversational, friendly and clear. Don't list all documents or links yet - just give an overview.
#                 """)
                
#                 result = llm.invoke(prompt.format(
#                     scheme_title=scheme_title,
#                     application_steps=json.dumps(application_steps),
#                     required_documents=json.dumps(required_documents),
#                     official_links=json.dumps(official_links)
#                 ))
                
#                 # Suggested responses
#                 suggested_responses = ["Yes, let's start with the application", "What documents will I need?", "Can you share the official links?"]
                
#                 return {
#                     "message": result.content,
#                     "suggested_responses": suggested_responses,
#                     "conversation_state": conversation_state,
#                     "show_next_button": True
#                 }
            
#             # If user asks about documents
#             if "documents" in user_message.lower() or "papers" in user_message.lower():
#                 required_documents = conversation_state.get("required_documents", [])
                
#                 if not required_documents and "documents_required" in scheme_details:
#                     required_documents = scheme_details["documents_required"]
#                     conversation_state["required_documents"] = required_documents
                
#                 prompt = PromptTemplate.from_template("""
#                 The user wants to know about required documents for the scheme:
                
#                 Scheme: {scheme_title}
#                 Required Documents: {required_documents}
                
#                 Create a message that:
#                 1. Lists all the required documents with explanations for each
#                 2. For each document, briefly explain how to obtain it if not commonly available
#                 3. Mention any special requirements (like notarization, formats, etc.)
#                 4. If no specific documents are listed, provide general guidance on common documents needed
                
#                 At the end, ask if they have these documents or need help obtaining any of them.
#                 Be detailed but conversational.
#                 """)
                
#                 result = llm.invoke(prompt.format(
#                     scheme_title=scheme_title,
#                     required_documents=json.dumps(required_documents if required_documents else ["Identity proof", "Address proof", "Income certificate"])
#                 ))
                
#                 conversation_state["documents_discussed"] = True
                
#                 # Suggested responses
#                 suggested_responses = ["I have all the documents", "How do I get an income certificate?", "Let's continue with the application"]
                
#                 return {
#                     "message": result.content,
#                     "suggested_responses": suggested_responses,
#                     "conversation_state": conversation_state,
#                     "show_next_button": True
#                 }
            
#             # If user asks about official links
#             if "links" in user_message.lower() or "website" in user_message.lower() or "official" in user_message.lower():
#                 official_links = conversation_state.get("official_links", [])
                
#                 if not official_links and "official_links" in scheme_details:
#                     for link_data in scheme_details["official_links"]:
#                         if isinstance(link_data, dict):
#                             link_text = f"{link_data.get('title', 'Official Link')}: {link_data.get('url', '')}"
#                             official_links.append(link_text)
#                         else:
#                             official_links.append(str(link_data))
                    
#                     conversation_state["official_links"] = official_links
                
#                 prompt = PromptTemplate.from_template("""
#                 Share official links for the scheme:
                
#                 Scheme: {scheme_title}
#                 Official Links: {official_links}
                
#                 Create a message that:
#                 1. Presents each official link with a description of what it's for
#                 2. Explains what the user can do on each site (e.g., get information, apply online, etc.)
#                 3. If no specific links are available, provide general guidance on finding official information
                
#                 Be helpful and clear about what each link is for. If there are no official links, suggest searching on the appropriate ministry or department website.
#                 """)
                
#                 result = llm.invoke(prompt.format(
#                     scheme_title=scheme_title,
#                     official_links=json.dumps(official_links if official_links else [f"Official government portal for {scheme_title}"])
#                 ))
                
#                 conversation_state["official_links_shared"] = True
                
#                 # Suggested responses
#                 suggested_responses = ["Thank you for the links", "Let's continue with the application"]
                
#                 return {
#                     "message": result.content,
#                     "suggested_responses": suggested_responses,
#                     "conversation_state": conversation_state,
#                     "show_next_button": True
#                 }
            
#             # If user wants more information before proceeding
#             if "more information" in user_message.lower() or "more details" in user_message.lower():
#                 # Get deadlines if available
#                 deadlines = scheme_details.get("deadlines", "Information about deadlines is not specified.")
                
#                 prompt = PromptTemplate.from_template("""
#                 The user wants more information before applying. Provide helpful context about:
                
#                 Scheme: {scheme_title}
#                 Details: {scheme_details}
#                 Deadlines: {deadlines}
                
#                 Include information about:
#                 1. Timeline for application processing (if known, otherwise give a general estimate)
#                 2. Any deadlines to be aware of
#                 3. Common challenges people face and how to overcome them
#                 4. Any additional benefits or special provisions not mentioned earlier
                
#                 At the end, ask if they're ready to start the application process now.
#                 """)
                
#                 result = llm.invoke(prompt.format(
#                     scheme_title=scheme_title,
#                     scheme_details=json.dumps(scheme_details),
#                     deadlines=deadlines
#                 ))
                
#                 # Suggested responses
#                 suggested_responses = ["Yes, I'm ready to apply now", "What documents will I need?"]
                
#                 return {
#                     "message": result.content,
#                     "suggested_responses": suggested_responses,
#                     "conversation_state": conversation_state,
#                     "show_next_button": True
#                 }
            
#             # Guide through application steps
#             application_steps = conversation_state["application_steps"]
#             current_step_index = conversation_state["current_step_index"]
            
#             # Check if we have any steps left
#             if current_step_index < len(application_steps):
#                 current_step = application_steps[current_step_index]
                
#                 prompt = PromptTemplate.from_template("""
#                 Explain the following application step in detail:
                
#                 Scheme: {scheme_title}
#                 Step {step_number}: {step_description}
                
#                 Create a helpful explanation that:
#                 1. Describes what this step involves in detail
#                 2. Provides practical tips for completing it successfully
#                 3. Mentions any documents or information needed for this step
#                 4. Addresses common issues or questions about this step
#                 5. If appropriate for this step, include relevant links or contact information
                
#                 At the end, ask if they understand or have questions about this step.
#                 Be conversational, helpful and thorough. If you don't have specific information about a detail, provide general guidance but be clear that they should verify with official sources.
#                 """)
                
#                 # Get specific details for this step
#                 step_details = ""
#                 documents_for_step = []
#                 links_for_step = []
                
#                 # Check if we have required documents for this step
#                 required_documents = conversation_state.get("required_documents", [])
#                 if required_documents and ("submit" in current_step.lower() or "document" in current_step.lower()):
#                     documents_for_step = required_documents
#                     step_details += f"\nRequired documents: {json.dumps(documents_for_step)}"
                
#                 # Check if we have official links for this step
#                 official_links = conversation_state.get("official_links", [])
#                 if official_links and ("online" in current_step.lower() or "website" in current_step.lower() or "form" in current_step.lower()):
#                     links_for_step = official_links
#                     step_details += f"\nRelevant links: {json.dumps(links_for_step)}"
                
#                 # Add contact information if available for relevant steps
#                 if "contact_info" in scheme_details and ("contact" in current_step.lower() or "office" in current_step.lower() or "help" in current_step.lower()):
#                     contacts = scheme_details["contact_info"]
#                     step_details += f"\nContact information: {json.dumps(contacts)}"
                
#                 result = llm.invoke(prompt.format(
#                     scheme_title=scheme_title,
#                     step_number=current_step_index + 1,
#                     step_description=current_step + step_details
#                 ))
                
#                 # Move to next step for next interaction
#                 conversation_state["current_step_index"] += 1
                
#                 # Check if this is the last step
#                 next_button = current_step_index < len(application_steps) - 1
                
#                 # Suggested responses
#                 suggested_responses = ["I understand, let's continue", "I have a question about this step"]
                
#                 return {
#                     "message": result.content,
#                     "suggested_responses": suggested_responses,
#                     "conversation_state": conversation_state,
#                     "show_next_button": next_button
#                 }
#             else:
#                 # All steps explained, move to FAQ stage
#                 conversation_state["current_stage"] = "faq"
                
#                 prompt = PromptTemplate.from_template("""
#                 The user has completed learning about the application process:
                
#                 Scheme: {scheme_title}
                
#                 Create a message that:
#                 1. Congratulates them for going through all application steps
#                 2. Summarizes the key points about the application process
#                 3. Asks if they have any other questions about the scheme
#                 4. Mentions you're available to help with FAQs about the scheme
                
#                 Be conversational, friendly and supportive.
#                 """)
                
#                 result = llm.invoke(prompt.format(scheme_title=scheme_title))
                
#                 # Suggested responses
#                 suggested_responses = ["I have a question", "What are the common FAQs?", "Thank you for your help"]
                
#                 return {
#                     "message": result.content,
#                     "suggested_responses": suggested_responses,
#                     "conversation_state": conversation_state,
#                     "show_next_button": False
#                 }
#     elif conversation_state["current_stage"] == "faq":
#         # Handle FAQs about the scheme
#         faqs = {}
        
#         # Check if FAQs are available in scheme details
#         if "faqs" in scheme_details:
#             # Handle different FAQ formats
#             if isinstance(scheme_details["faqs"], list):
#                 # Handle list of simple strings
#                 if all(isinstance(item, str) for item in scheme_details["faqs"]):
#                     # Convert list to dict for consistent handling
#                     for i, faq in enumerate(scheme_details["faqs"]):
#                         faqs[faq] = ""  # No answers provided in list format
#                 # Handle list of dicts with question/answer pairs
#                 elif all(isinstance(item, dict) and "question" in item and "answer" in item for item in scheme_details["faqs"]):
#                     for item in scheme_details["faqs"]:
#                         faqs[item["question"]] = item["answer"]
#             elif isinstance(scheme_details["faqs"], dict):
#                 faqs = scheme_details["faqs"]
        
#         # If user asks for common FAQs
#         if "common faqs" in user_message.lower() or "what are the faqs" in user_message.lower():
#             if faqs:
#                 # Format FAQs based on their structure
#                 if all(value == "" for value in faqs.values()):
#                     # List-style FAQs with no answers
#                     faq_list = "\n".join([f"- {q}" for q in faqs.keys()])
#                 else:
#                     # Dictionary-style FAQs with questions and answers
#                     faq_list = "\n".join([f"- {q}" for q in faqs.keys()])
                
#                 message = f"Here are some commonly asked questions about the {scheme_title} scheme:\n\n{faq_list}\n\nWhich of these would you like me to answer in detail?"
                
#                 # Get first two FAQs for suggested responses
#                 faq_keys = list(faqs.keys())
#                 suggested_responses = [faq_keys[0][:40] + "..." if len(faq_keys[0]) > 40 else faq_keys[0]]
#                 if len(faq_keys) > 1:
#                     suggested_responses.append(faq_keys[1][:40] + "..." if len(faq_keys[1]) > 40 else faq_keys[1])
                
#                 return {
#                     "message": message,
#                     "suggested_responses": suggested_responses,
#                     "conversation_state": conversation_state,
#                     "show_next_button": False
#                 }
#             else:
#                 # Generic FAQs if none provided
#                 generic_faqs = {
#                     "How long does the application process take?": 
#                         "Processing times vary by scheme and location, but typically takes 4-6 weeks after submission. You can check the status online or at the relevant office.",
                    
#                     "What happens after I submit my application?": 
#                         "After submission, your application goes through verification, where officials check your details and documents. You'll usually receive a confirmation and reference number for tracking.",
                    
#                     "Who can I contact if I have issues with my application?": 
#                         "For issues, contact the relevant government department handling the scheme or visit the local office. Keep your application number handy when making inquiries.",
                    
#                     "Can I apply for multiple schemes simultaneously?": 
#                         "Yes, you can generally apply for multiple government schemes if you meet the eligibility criteria for each one. There's no restriction on applying to different schemes.",
                    
#                     "How will I be notified if my application is approved?": 
#                         "Most schemes notify through SMS, email, or postal mail. Some may require you to check status online using your application reference number."
#                 }
                
#                 faq_list = "\n".join([f"- {q}" for q in generic_faqs.keys()])
#                 message = f"Here are some commonly asked questions about government schemes like {scheme_title}:\n\n{faq_list}\n\nWhich of these would you like me to answer in detail?"
                
#                 # Set suggested responses as first two questions
#                 keys = list(generic_faqs.keys())
#                 suggested_responses = [keys[0], keys[2]]
                
#                 return {
#                     "message": message,
#                     "suggested_responses": suggested_responses,
#                     "conversation_state": conversation_state,
#                     "show_next_button": False
#                 }
        
#         # Check if user question matches any FAQ exactly
#         user_question_lower = user_message.lower()
#         for question, answer in faqs.items():
#             if question.lower() in user_question_lower or user_question_lower in question.lower():
#                 # Found a matching FAQ
#                 if answer:  # If we have a pre-defined answer
#                     message = f"{answer}\n\nDo you have any other questions about the scheme?"
#                 else:
#                     # Generate answer using LLM
#                     prompt = PromptTemplate.from_template("""
#                     Answer this FAQ about the government scheme:
                    
#                     Scheme: {scheme_title}
#                     Scheme Details: {scheme_details}
#                     Question: {question}
                    
#                     Provide a detailed, helpful answer based on the scheme information provided. Be conversational and clear.
#                     """)
                    
#                     result = llm.invoke(prompt.format(
#                         scheme_title=scheme_title,
#                         scheme_details=json.dumps(scheme_details),
#                         question=question
#                     ))
                    
#                     message = f"{result.content}\n\nDo you have any other questions about the scheme?"
                
#                 # Add to answered questions
#                 conversation_state["questions_answered"].append(question)
                
#                 # Get other FAQs for suggested responses
#                 other_questions = [q for q in faqs.keys() if q != question and q not in conversation_state["questions_answered"]]
#                 suggested_responses = []
                
#                 if other_questions:
#                     suggested_responses = [other_questions[0][:40] + "..." if len(other_questions[0]) > 40 else other_questions[0]]
#                     if len(other_questions) > 1:
#                         suggested_responses.append(other_questions[1][:40] + "..." if len(other_questions[1]) > 40 else other_questions[1])
#                 else:
#                     suggested_responses = ["No more questions, thank you"]
                
#                 return {
#                     "message": message,
#                     "suggested_responses": suggested_responses,
#                     "conversation_state": conversation_state,
#                     "show_next_button": False
#                 }
        
#         # Answer user's specific question
#         prompt = PromptTemplate.from_template("""
#         Answer the user's question about the scheme:
        
#         Scheme: {scheme_title}
#         Scheme Details: {scheme_details}
#         User Question: {user_question}
        
#         Provide a helpful, accurate answer based on the available information. If you don't know the specific answer, give general guidance but clearly state that they should verify with the official sources.
        
#         Be conversational, helpful and concise.
#         """)
        
#         result = llm.invoke(prompt.format(
#             scheme_title=scheme_title,
#             scheme_details=json.dumps(scheme_details),
#             user_question=user_message
#         ))
        
#         # Add to answered questions
#         conversation_state["questions_answered"].append(user_message)
        
#         # Suggested responses
#         suggested_responses = ["I have another question", "Thank you, that's all I needed"]
        
#         return {
#             "message": result.content,
#             "suggested_responses": suggested_responses,
#             "conversation_state": conversation_state,
#             "show_next_button": False
#         }
    
#     # Default fallback for any other stage
#     prompt = PromptTemplate.from_template("""
#     The user has sent the following message during a conversation about a government scheme:
    
#     Scheme: {scheme_title}
#     User Message: {user_message}
    
#     Respond helpfully, addressing their query or comment in a conversational way. If you're not sure what they're asking, politely ask for clarification.
#     """)
    
#     result = llm.invoke(prompt.format(
#         scheme_title=scheme_title,
#         user_message=user_message
#     ))
    
#     return {
#         "message": result.content,
#         "suggested_responses": ["Tell me more about eligibility", "How do I apply?"],
#         "conversation_state": conversation_state,
#         "show_next_button": False
#     }
# # Translation API service
def translate_text(text, source_language="tamil", target_language="english"):
    # Using Google LLM for translation
    prompt = PromptTemplate.from_template("""
    Translate the following text from {source_language} to {target_language}:
    
    {text}
    
    Provide only the translated text without any explanations or additional comments.
    """)
    
    llm = get_llm()
    result = llm.invoke(prompt.format(
        source_language=source_language,
        target_language=target_language,
        text=text
    ))
    
    return result.content

# API Endpoints
@app.post("/recommend", response_model=SchemeMatchResponse)
async def recommend(request: RecommendationRequest):
    # Validate input
    if not request.description and not request.categories:
        raise HTTPException(status_code=400, detail="Either description or categories must be provided")
    
    # Search for relevant schemes using database vector store
    matched_schemes = search_schemes(request)
    
    return {"schemes": matched_schemes}

@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    # Ensure conversation_state has valid structure if provided
    if request.conversation_state is None or "current_stage" not in request.conversation_state:
        # Initialize a new conversation state with default values
        conversation_state = {
            "current_stage": "introduction",
            "eligibility_checked": False,
            "eligibility_criteria": [],
            "current_eligibility_index": 0,
            "application_started": False,
            "application_steps": [],
            "current_step_index": 0,
            "questions_answered": [],
            "benefits_explained": False,
            "faqs_offered": False,
            "documents_discussed": [],
            "official_links_shared": False
        }
    else:
        # Use provided conversation state
        conversation_state = request.conversation_state
    
    # Translate Tamil message to English if needed
    user_message = request.user_message
    if request.language.lower() == "tamil":
        user_message = translate_text(user_message, "tamil", "english")
    
    # Process the chat conversation
    response = handle_chat_conversation(
        request.scheme_id,
        user_message,
        conversation_state
    )
    
    # Translate response back to Tamil if needed
    if request.language.lower() == "tamil":
        response["message"] = translate_text(response["message"], "english", "tamil")
        response["suggested_responses"] = [
            translate_text(resp, "english", "tamil") 
            for resp in response["suggested_responses"]
        ]
    
    return response

@app.post("/translate", response_model=TranslationResponse)
async def translate(request: TranslationRequest):
    translated_text = translate_text(
        request.text,
        request.source_language,
        request.target_language
    )
    
    return {"translated_text": translated_text}


@app.get("/categories", response_model=List[str])
async def get_categories():
    """Get all available categories."""
    conn = get_db_connection()
    categories = conn.execute('SELECT name FROM categories ORDER BY name').fetchall()
    conn.close()
    return [category['name'] for category in categories]

@app.on_event("startup")
async def startup_event():
    print("Starting API...")
  
    try:
        global json_store
        json_store = get_json_vector_store()
        print("JSON embeddings loaded successfully")
    except Exception as e:
        print(f"Error loading JSON embeddings: {e}")
if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)