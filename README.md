# Infix-Postfix Expression Parser

An expression converter that transforms infix notation to postfix notation and demonstrates stack-based evaluation.

## 🚀 Features

### Core Functionality
- **Infix to Postfix Conversion**: Converts standard mathematical expressions (e.g., `5 + 3 * 2`) to postfix notation (e.g., `5 3 2 * +`)
- **Stack-Based Evaluation**: Step-by-step visualization of postfix expression evaluation using a stack data structure
- **Real-time Validation**: Comprehensive input validation with detailed error messages
- **Interactive Visualization**: Watch the stack grow and shrink as operations are performed

### Supported Operations
- **Arithmetic Operators**: `+`, `-`, `*`, `/`, `^` (exponentiation)
- **Parentheses**: Full support for nested parentheses with proper precedence handling
- **Decimal Numbers**: Support for floating-point numbers
- **Operator Precedence**: Follows standard mathematical order of operations (PEMDAS)


## 🛠️ Installation

### Quick Start
1. Clone the repository:
   ```bash
   git clone https://github.com/jd-jones-ases/infix-postfix.git
   cd infix-postfix
   ```

2. Open `index.html` in your web browser, or serve it using a local web server:
   ```bash
   # Using Python 3
   python -m http.server 8000
   
   # Using Node.js (with http-server)
   npx http-server
   
   # Using PHP
   php -S localhost:8000
   ```

### File Structure
```
infix-postfix/
├── index.html          # Main HTML structure
├── script.js           # Core JavaScript functionality
├── styles.css          # Neural network-inspired styling
├── README.md           # Project documentation
└── LICENSE             # MIT License
```

## 📖 Usage

### Basic Usage
1. **Enter Expression**: Type a mathematical expression in the input field (e.g., `3 + 4 * 2`)
2. **Parse**: Click the "PARSE" button to convert to postfix notation
3. **Initialize Resolver**: Click "INITIALIZE RESOLVER" to begin stack evaluation
4. **Step Through**: Use "EXECUTE STEP" to see each step of the evaluation process
5. **View Result**: The final computed value appears when evaluation is complete

### Example Expressions
```
Simple: 5 + 3
Complex: (3 + 4) * (2 - 1)
With Exponents: 2 ^ 3 + 1
Nested: ((1 + 2) * 3) / (4 - 2)
Decimals: 3.14 + 2.86
```

### Expression Rules
- Use standard arithmetic operators: `+`, `-`, `*`, `/`, `^`
- Parentheses are supported and properly handled
- Decimal numbers are accepted
- Spaces are optional but recommended for readability
- Expressions must be mathematically valid (balanced parentheses, proper operator placement)

## 🔧 Technical Details

### Algorithm Implementation
- **Shunting Yard Algorithm**: Efficient conversion from infix to postfix notation
- **Stack-Based Evaluation**: Standard postfix evaluation using a stack data structure
- **Operator Precedence**: Proper handling of mathematical operator precedence
- **Input Validation**: Comprehensive error checking and user feedback

### Browser Compatibility
- Modern browsers (Chrome, Firefox, Safari, Edge)
- ES6+ JavaScript features
- CSS Grid and Flexbox layouts
- No external dependencies required

### Performance
- Lightweight and fast
- Client-side processing only
- Responsive design optimized for all screen sizes
- Minimal resource usage

### Development Setup
1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes
4. Test thoroughly across different browsers
5. Submit a pull request

### Code Style
- Use meaningful variable names
- Comment complex algorithms
- Follow existing code formatting
- Ensure responsive design compatibility

## 🐛 Known Issues

- Very large numbers may cause precision issues in JavaScript
- Expression validation could be enhanced for edge cases
- Mobile keyboard may obscure input on small screens

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Inspired by classic computer science algorithms and data structures
- Design influenced by cyberpunk and neural network aesthetics
- Built with modern web technologies for optimal user experience

## 📞 Support

If you find this project helpful, consider:
- ⭐ Starring the repository
- 🐛 Reporting bugs via GitHub Issues
- 💡 Suggesting features or improvements
- 💖 Supporting development via [PayPal](https://www.paypal.com/paypalme/jdjonestexas)

---

**Neural processing requires continuous optimization. Support never expected, but always appreciated.**