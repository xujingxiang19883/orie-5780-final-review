'use strict';

const studyDiagrams = {
  'pca:0': {kind:'scatter', caption:'The blue line is the first principal axis. The orange dashed segment takes the sample x=(2,0) to its projection x̂=(1,1), meeting the axis at a right angle.',
    points:[[2,0,'x'],[1,1,'x̂'],[0,0,'0']], lines:[[-.35,-.35,2,2]], residuals:[[2,0,1,1]]},
  'pca:6': {kind:'scatter', caption:'The principal axis passes through the training mean μ=(10,5). Project (13,9) horizontally onto (10,9). The projection lies 4 units above μ, so the score is 4.',
    points:[[13,9,'x'],[10,9,'x̂'],[10,5,'μ']], lines:[[10,4.3,10,10]], residuals:[[13,9,10,9]]},
  'mock-4:5:1': {kind:'scatter', caption:'Each dashed segment connects two differently labeled points with the same score. Each score, −4 and +4, has one positive and one negative example.',
    points:[[-4,1,'+'],[-4,-1,'−'],[4,1,'+'],[4,-1,'−'],[-4,0,'−4'],[4,0,'4']], lines:[[-4.7,0,4.7,0]], residuals:[[-4,-1,-4,1],[4,-1,4,1]]},
  'mock-5:5:1': {kind:'scatter', caption:'Keeping the horizontal axis gives two scores. At either score, the upper and lower points overlap, so the original upper/lower groups cannot be recovered from the PCA score.',
    points:[[-3,1,'Upper'],[-3,-1,'Lower'],[3,1,'Upper'],[3,-1,'Lower'],[-3,0,'−3'],[3,0,'3']], lines:[[-3.7,0,3.7,0]], residuals:[[-3,-1,-3,1],[3,-1,3,1]]},
  'cnn:0': {kind:'grids', caption:'The blue cells make up the first window. The kernel subtracts the right column from the left. The yellow cell is the only response selected by global max pooling.',
    grids:[
      {name:'Input and first window', values:[[1,0,2],[2,1,0],[0,1,1]], selected:[0,1,3,4]},
      {name:'Kernel weights', values:[[1,-1],[1,-1]]},
      {name:'Raw responses', values:[[2,-1],[0,1]]},
      {name:'Subtract 1, then ReLU', values:[[1,0],[0,0]], winners:[0]}
    ]},
  'cnn:2': {kind:'grids',caption:'The three rows show the layer-one windows read by one layer-two output. Starts are two cells apart, and their union covers original input positions 0–6.',
    grids:[{name:'Input positions covered by each window', values:[['0','1','2','3','4','5','6'],['●','●','●','','','',''],['','','●','●','●','',''],['','','','','●','●','●']], selected:[0,1,2,3,4,5,6,7,8,9,16,17,18,25,26,27]}]},
  'mock-1:4:0': {kind:'grids', caption:'Three cells share the maximum of 1. The row-major tie rule visits the upper-left cell first, which determines the backward pass in the next part.',
    grids:[
      {name:'Convolution kernel',values:[[1,0],[0,-1]]},
      {name:'Responses after bias',values:[[1,0],[1,1]]},
      {name:'Candidates after ReLU',values:[[1,0],[1,1]],selected:[0,2,3]}
    ]},
  'mock-1:4:1': {kind:'grids', caption:'Max pooling sends gradient 2 to the selected upper-left window. The four shared-kernel gradients are the entries of that input patch times 2.',
    grids:[
      {name:'Selected pooling cell',values:[[1,0],[1,1]],winners:[0]},
      {name:'Input patch at that cell',values:[[1,2],[0,1]],selected:[0,1,2,3]},
      {name:'Kernel gradient',values:[[2,4],[0,2]],selected:[0,1,2,3]}
    ]},
  'lm:1': {kind:'attention', caption:'Each row is a query. Position 2 can allocate weight only to keys 1 and 2. Key 3 is excluded from both the softmax denominator and the weighted sum.', row:1,
    weights:['1/4','3/4','0'], values:['2','6','20']},
  'lm:7': {kind:'attention', caption:'The query at position 3 masks key 4 first, so the remaining unnormalized weights are 1, 2, and 3. Zeroing only the value leaves a mistaken denominator of 12.', row:2,
    weights:['1/6','1/3','1/2','0'], values:['1','2','5','10']},
  'mock-2:6:0': {kind:'attention', caption:'Read row 2 for this question. The two allowed keys have weights 2/3 and 1/3. Future keys lie above the causal diagonal.', row:1,
    weights:['2/3','1/3','0'], values:['3','9','12']},
  'mock-5:6:0': {kind:'attention', caption:'The two allowed keys receive weights 3/4 and 1/4. Apply those weights to the numbers in the Value row.',row:1,
    weights:['3/4','1/4'],values:['4','0']}
};

const workedEquations = {
  'prob:0': String.raw`\begin{aligned}
m_+ &= \tfrac14\cdot\tfrac45\cdot\tfrac34 = \tfrac{12}{80}\\
m_- &= \tfrac34\cdot\tfrac15\cdot\tfrac14 = \tfrac{3}{80}\\
P(Y=1\mid A=B=1) &= \frac{m_+}{m_++m_-}
= \frac{12/80}{15/80} = \frac45
\end{aligned}`,
  'svm:1': String.raw`\begin{aligned}
2w-b&\ge 1,\qquad 4w+b\ge 1\\
6w&\ge 2\\
w^*&=\frac13,\qquad b^*=-\frac13
\end{aligned}`,
  'kernels:1': String.raw`\begin{aligned}
K&=\begin{bmatrix}1&2\\2&1\end{bmatrix},\qquad
c=\begin{bmatrix}1\\-1\end{bmatrix}\\
c^\top Kc&=\begin{bmatrix}1&-1\end{bmatrix}
\begin{bmatrix}-1\\1\end{bmatrix}=-2
\end{aligned}`,
  'bv:2': String.raw`\begin{aligned}
\widehat g_D-Y
&=(\widehat g_D-m)+(m-f)-\varepsilon\\
\mathbb E[(\widehat g_D-Y)^2]
&=\operatorname{Var}_D(\widehat g_D)+(m-f)^2+\operatorname{Var}(\varepsilon\mid x)
\end{aligned}`,
  'cnn:0': String.raw`\begin{aligned}
Z &= \begin{bmatrix}2&-1\\0&1\end{bmatrix}
-\begin{bmatrix}1&1\\1&1\end{bmatrix}
\\ &\quad=\begin{bmatrix}1&-2\\-1&0\end{bmatrix}\\
\operatorname{ReLU}(Z)&=\begin{bmatrix}1&0\\0&0\end{bmatrix}\\ \max\operatorname{ReLU}(Z)&=1
\end{aligned}`,
  'pca:0': String.raw`\begin{aligned}
Su_1&=\begin{bmatrix}3&1\\1&3\end{bmatrix}
      \frac{1}{\sqrt2}\begin{bmatrix}1\\1\end{bmatrix}=4u_1\\
z&=u_1^\top x=\frac{2}{\sqrt2}\\
\widehat x&=zu_1=\begin{bmatrix}1\\1\end{bmatrix}\\ \|x-\widehat x\|^2&=2
\end{aligned}`,
  'pca:6': String.raw`\begin{aligned}
x-\mu&=\begin{bmatrix}3\\4\end{bmatrix},\qquad
z = \begin{bmatrix}0&1\end{bmatrix}\begin{bmatrix}3\\4\end{bmatrix}=4\\
\widehat x&=\mu+zu=\begin{bmatrix}10\\5\end{bmatrix}
+\begin{bmatrix}0\\4\end{bmatrix}=\begin{bmatrix}10\\9\end{bmatrix}
\end{aligned}`,
  'lm:1': String.raw`\begin{aligned}
w_{\rm causal}&=\frac{(1,3,0)}{1+3+0}\\ &\quad=\left(\frac14,\frac34,0\right)\\
o_{\rm causal}&=\frac14(2)+\frac34(6)+0(20)=5\\
o_{\rm unmasked}&=\frac{2+18+160}{12}=15
\end{aligned}`,
  'lm:7': String.raw`\begin{aligned}
o_{\rm causal}&=\frac{1\cdot1+2\cdot2+3\cdot5}{1+2+3}=\frac{10}{3}\\
o_{\rm unmasked}&=\frac{1\cdot1+2\cdot2+3\cdot5+6\cdot10}{1+2+3+6}=\frac{20}{3}
\end{aligned}`,
  'mock-1:1:0': String.raw`\begin{aligned}
\frac{\partial \ell}{\partial m}
&=\frac{-e^{-m}}{1+e^{-m}}=-\frac1{1+e^m}\\
\nabla_{(w,b)}\ell
&=\frac{\partial\ell}{\partial m}\nabla_{(w,b)} m
=-\frac{y(x,1)}{1+e^{y(wx+b)}}
\end{aligned}`,
  'mock-1:4:1': String.raw`\begin{aligned}
\frac{\partial L}{\partial m}&=(2-1)\cdot 2=2\\
\nabla_W L&=2\begin{bmatrix}1&2\\0&1\end{bmatrix}
=\begin{bmatrix}2&4\\0&2\end{bmatrix},
\qquad \frac{\partial L}{\partial b}=2
\end{aligned}`,
  'mock-2:6:0': String.raw`\begin{aligned}
o_{\rm causal}&=\frac{2(3)+1(9)}{2+1}=5\\
o_{\rm unmasked}&=\frac{2(3)+1(9)+4(12)}{2+1+4}=9
\end{aligned}`,
  'mock-3:3:0': String.raw`\begin{aligned}
H_1&=\left\lfloor\frac{15+2-3}{2}\right\rfloor+1=8\\
H_2&=\left\lfloor\frac{8-3}{1}\right\rfloor+1=6\\
H_{\rm pool}&=\left\lfloor\frac{6-2}{2}\right\rfloor+1=3
\end{aligned}`,
  'mock-3:4:2': String.raw`\begin{aligned}
R(\widehat h)&\le \widehat R(\widehat h)+0.03=0.11\\
R(\widehat h)&\le \widehat R(\widehat h)+0.03\\
&\le \widehat R(h^\star)+0.03\\
&\le R(h^\star)+0.06
\end{aligned}`,
  'mock-4:6:1': String.raw`\begin{aligned}
B&\sim \operatorname{Bin}(25,\tfrac12),\qquad G=4B\\
\operatorname{Var}(G)&=4^2\operatorname{Var}(B)=16\cdot\frac{25}{4}=100\\
z&=\frac{64-50}{\sqrt{100}}=1.4
\end{aligned}`,
  'mock-5:1:1': String.raw`\begin{aligned}
K&=\begin{bmatrix}4&1&4\\1&4&4\\4&4&9\end{bmatrix}\\
c^\top Kc&=\left\|\sum_i c_i\phi(x_i)\right\|^2\ge 0
\end{aligned}`,
  'mock-5:4:1': String.raw`\begin{aligned}
\frac{\mathrm d L}{\mathrm d w}
&=\underbrace{2\cdot h}_{\text{output edge}}
+\underbrace{2\cdot x}_{\text{hidden edge}}\\
&=2(1)+2(2)=6
\end{aligned}`
};
