import sys
import os

# Ensure we are in the project root
project_root = os.path.dirname(os.path.abspath(__file__))
os.chdir(project_root)

from parser.parse_docx import main as parse_questions
from automation.playwright_script import run

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Error: Missing Add Question URL")
        sys.exit(1)
        
    add_url = sys.argv[1]
    
    print("--- STARTING PARSER ---")
    parse_questions()
    
    print("\n--- STARTING AUTOMATION ---")
    run(add_url)
