#!/usr/bin/env python3
"""
Local ML Server Setup & Management
Setup Qwen 3.5 0.8B model with Ollama for local inference

Usage:
    python setup_and_run_model.py --setup     # Download and setup model
    python setup_and_run_model.py --check     # Check system specs
    python setup_and_run_model.py --serve     # Run the model server
    python setup_and_run_model.py --all       # Setup + serve
"""

import os
import sys
import subprocess
import platform
import json
from pathlib import Path
from typing import Dict, List, Optional
import argparse
import shutil

# Color codes for terminal output
class Colors:
    HEADER = '\033[95m'
    BLUE = '\033[94m'
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'
    UNDERLINE = '\033[4m'

def print_header(text: str):
    print(f"\n{Colors.BOLD}{Colors.HEADER}{'='*60}")
    print(f"{text:^60}")
    print(f"{'='*60}{Colors.ENDC}\n")

def print_success(text: str):
    print(f"{Colors.GREEN}✓ {text}{Colors.ENDC}")

def print_error(text: str):
    print(f"{Colors.RED}✗ {text}{Colors.ENDC}")

def print_warning(text: str):
    print(f"{Colors.YELLOW}⚠ {text}{Colors.ENDC}")

def print_info(text: str):
    print(f"{Colors.BLUE}ℹ {text}{Colors.ENDC}")


class SystemCheck:
    """Check system specifications and prerequisites"""
    
    @staticmethod
    def get_system_info() -> Dict:
        """Get system information"""
        return {
            'os': platform.system(),
            'arch': platform.machine(),
            'python_version': platform.python_version(),
        }
    
    @staticmethod
    def get_ram_gb() -> Optional[float]:
        """Get total system RAM in GB"""
        try:
            import psutil
            return psutil.virtual_memory().total / (1024**3)
        except ImportError:
            # Fallback: parse from system commands
            system = platform.system()
            try:
                if system == 'Windows':
                    import ctypes
                    ram = ctypes.c_ulonglong(0)
                    ctypes.windll.kernel32.GlobalMemoryStatusEx(
                        ctypes.byref(ctypes.c_ulonglong(ctypes.sizeof(ctypes.c_ulonglong))),
                        ctypes.byref(ram)
                    )
                    return ram.value / (1024**3)
                elif system in ['Darwin', 'Linux']:
                    result = subprocess.run(['free', '-b'], capture_output=True, text=True)
                    if result.returncode == 0:
                        parts = result.stdout.split('\n')[1].split()
                        return int(parts[1]) / (1024**3)
            except Exception:
                pass
        return None
    
    @staticmethod
    def check_cuda() -> bool:
        """Check if CUDA is available"""
        try:
            result = subprocess.run(['nvidia-smi'], capture_output=True, timeout=5)
            return result.returncode == 0
        except (FileNotFoundError, subprocess.TimeoutExpired):
            return False
    
    @staticmethod
    def check_ollama_installed() -> bool:
        """Check if Ollama is installed"""
        return shutil.which('ollama') is not None
    
    @staticmethod
    def check_ollama_running() -> bool:
        """Check if Ollama server is running"""
        try:
            import urllib.request
            urllib.request.urlopen('http://localhost:11434/api/tags', timeout=2)
            return True
        except Exception:
            return False
    
    def run_all_checks(self):
        """Run all system checks"""
        print_header("SYSTEM COMPATIBILITY CHECK")
        
        # Basic info
        info = self.get_system_info()
        print_info(f"Operating System: {info['os']} ({info['arch']})")
        print_info(f"Python Version: {info['python_version']}")
        
        # RAM
        ram = self.get_ram_gb()
        if ram:
            print_info(f"Total RAM: {ram:.1f} GB")
            if ram >= 16:
                print_success("RAM: Sufficient for Qwen 0.8B")
            elif ram >= 8:
                print_warning("RAM: Marginal (8GB), may struggle with model + app")
            else:
                print_error("RAM: Too low (<8GB), model may not run")
        else:
            print_warning("RAM: Could not detect")
        
        # GPU
        has_cuda = self.check_cuda()
        if has_cuda:
            print_success("NVIDIA GPU detected (CUDA available)")
        else:
            print_warning("No NVIDIA GPU detected (will use CPU, 5-10x slower)")
        
        # Ollama
        ollama_installed = self.check_ollama_installed()
        if ollama_installed:
            print_success("Ollama installed")
            
            ollama_running = self.check_ollama_running()
            if ollama_running:
                print_success("Ollama server is running")
            else:
                print_warning("Ollama not running (start with 'ollama serve')")
        else:
            print_error("Ollama not installed - download from https://ollama.ai")
        
        print("\n" + "="*60)
        return {
            'ram': ram,
            'cuda': has_cuda,
            'ollama_installed': ollama_installed,
            'ollama_running': ollama_running if ollama_installed else False,
        }


class ModelSetup:
    """Handle model downloading and setup"""
    
    MODEL_NAME = "qwen2.5:0.5b"
    MODEL_SIZE_GB = 0.5
    
    @staticmethod
    def pull_model():
        """Pull the model from Ollama"""
        print_header(f"PULLING MODEL: {ModelSetup.MODEL_NAME}")
        print_info(f"Model size: ~{ModelSetup.MODEL_SIZE_GB} GB")
        print_info("This may take 5-10 minutes on first run...")
        print()
        
        try:
            result = subprocess.run(
                ['ollama', 'pull', ModelSetup.MODEL_NAME],
                check=False
            )
            if result.returncode == 0:
                print_success(f"Successfully pulled {ModelSetup.MODEL_NAME}")
                return True
            else:
                print_error(f"Failed to pull model")
                return False
        except FileNotFoundError:
            print_error("Ollama not found. Install from https://ollama.ai")
            return False
    
    @staticmethod
    def list_models() -> List[str]:
        """List available models in Ollama"""
        try:
            result = subprocess.run(
                ['ollama', 'list'],
                capture_output=True,
                text=True,
                check=False
            )
            if result.returncode == 0:
                lines = result.stdout.strip().split('\n')[1:]  # Skip header
                return [line.split()[0] for line in lines if line.strip()]
        except FileNotFoundError:
            pass
        return []
    
    @staticmethod
    def verify_model() -> bool:
        """Verify model is available via API"""
        try:
            import urllib.request
            import json
            
            response = urllib.request.urlopen('http://localhost:11434/api/tags', timeout=5)
            data = json.loads(response.read().decode())
            
            models = [m.get('name', '') for m in data.get('models', [])]
            return ModelSetup.MODEL_NAME in models
        except Exception:
            return False


class ModelServer:
    """Manage the Ollama model server"""
    
    @staticmethod
    def start_server():
        """Start the Ollama server"""
        print_header("STARTING MODEL SERVER")
        print_info("Starting Ollama on http://localhost:11434")
        print_info("Press Ctrl+C to stop")
        print()
        
        try:
            subprocess.run(['ollama', 'serve'], check=False)
        except FileNotFoundError:
            print_error("Ollama not found. Install from https://ollama.ai")
            sys.exit(1)
        except KeyboardInterrupt:
            print_info("\nServer stopped")
    
    @staticmethod
    def test_server():
        """Test if server is responding"""
        print_info("Testing model server...")
        try:
            import urllib.request
            import json
            
            response = urllib.request.urlopen('http://localhost:11434/api/tags', timeout=5)
            data = json.loads(response.read().decode())
            
            models = data.get('models', [])
            if models:
                print_success(f"Server responding! {len(models)} model(s) available")
                for model in models:
                    name = model.get('name', 'unknown')
                    size = model.get('size', 0)
                    size_gb = size / (1024**3)
                    print(f"  • {name} ({size_gb:.2f} GB)")
                return True
            else:
                print_error("Server responding but no models found")
                return False
        except Exception as e:
            print_error(f"Server not responding: {e}")
            return False


class Environment:
    """Manage environment configuration"""
    
    ENV_FILE = Path('./client/.env.local')
    
    @staticmethod
    def create_env_file():
        """Create .env.local with model configuration"""
        print_header("CREATING ENVIRONMENT FILE")
        
        env_content = """# Local Model Configuration
LOCAL_MODEL_SERVER=http://localhost:11434
LOCAL_MODEL_NAME=qwen2.5:0.5b

# Application Configuration
NEXT_PUBLIC_API_URL=http://localhost:3000
# Add any other environment variables below:
"""
        
        try:
            if Environment.ENV_FILE.exists():
                print_warning(f"File already exists: {Environment.ENV_FILE}")
                response = input("Overwrite? (y/n): ").lower()
                if response != 'y':
                    print_info("Skipped")
                    return True
            
            Environment.ENV_FILE.parent.mkdir(parents=True, exist_ok=True)
            Environment.ENV_FILE.write_text(env_content)
            print_success(f"Created {Environment.ENV_FILE}")
            return True
        except Exception as e:
            print_error(f"Failed to create env file: {e}")
            return False


def main():
    parser = argparse.ArgumentParser(
        description='Setup and manage local Qwen 3.5 0.8B model'
    )
    parser.add_argument('--check', action='store_true', help='Check system specs')
    parser.add_argument('--setup', action='store_true', help='Download model and setup')
    parser.add_argument('--serve', action='store_true', help='Run model server')
    parser.add_argument('--test', action='store_true', help='Test model server')
    parser.add_argument('--all', action='store_true', help='Setup + serve')
    parser.add_argument('--list', action='store_true', help='List available models')
    
    args = parser.parse_args()
    
    # Default to --all if no arguments
    if not any([args.check, args.setup, args.serve, args.test, args.all, args.list]):
        args.all = True
    
    # System check
    if args.check or args.all:
        check = SystemCheck()
        check.run_all_checks()
    
    # List models
    if args.list:
        print_header("AVAILABLE MODELS")
        models = ModelSetup.list_models()
        if models:
            for model in models:
                print(f"  • {model}")
        else:
            print_info("No models found")
        return
    
    # Setup
    if args.setup or args.all:
        print_header("SETUP")
        
        # Create env file
        Environment.create_env_file()
        print()
        
        # Pull model
        ModelSetup.pull_model()
        print()
        
        # Verify
        if ModelSetup.verify_model():
            print_success("Model setup complete!")
        else:
            print_warning("Model not yet verified (server may need to be running)")
    
    # Test
    if args.test:
        ModelServer.test_server()
        return
    
    # Serve
    if args.serve or args.all:
        print()
        ModelServer.start_server()


if __name__ == '__main__':
    main()
    """
    data = request.json
    if not data or 'messages' not in data:
        return jsonify({"error": "Invalid request, missing messages array"}), 400
    
    messages = data['messages']
    
    # Use the model's chat template to format the system + user prompts correctly
    try:
        prompt = tokenizer.apply_chat_template(
            messages, 
            tokenize=False, 
            add_generation_prompt=True
        )
    except Exception as e:
        # Fallback if chat template fails
        prompt = "\n".join([f"{m['role']}: {m['content']}" for m in messages]) + "\nassistant:"
    
    inputs = tokenizer(prompt, return_tensors="pt").to(model.device)
    
    # Generate the response
    print("Generating response...")
    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_new_tokens=300,        # Match max token expectation from route
            temperature=0.7,
            do_sample=True,
            pad_token_id=tokenizer.eos_token_id
        )
        
    # Extract only the generated response (excluding the prompt part)
    input_length = inputs.input_ids.shape[1]
    generated_tokens = outputs[0][input_length:]
    
    response_text = tokenizer.decode(generated_tokens, skip_special_tokens=True).strip()
    print("Response generated successfully.")
    
    # Respond in the JSON format expected by your Next.js app
    return jsonify({"message": response_text})

if __name__ == '__main__':
    print("==========================================")
    print(f" Mind Mitra API Backend is running ")
    print(f" Model: {MODEL_NAME}")
    print(f" Port:  {PORT}")
    print("==========================================")
    # Start the Flask web server
    app.run(host='0.0.0.0', port=PORT)
